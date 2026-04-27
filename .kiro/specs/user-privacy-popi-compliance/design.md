# Design Document: User Privacy & POPI Compliance

## Overview

This feature introduces user privacy protections and POPI Act (Protection of Personal Information Act, Act 4 of 2013) compliance for Prince Math Academy. The platform currently exposes users' real names in the messaging system, comments, and leaderboard, and collects personal data without explicit consent disclosures. This design addresses four concerns:

1. **Display name / pseudonym** — users choose a username during registration that is shown in all public-facing areas instead of their legal name.
2. **Subscription privacy** — the user listing API used by the Messages page must not return subscription or payment fields to other users.
3. **POPI Act consent** — a privacy notice and consent checkbox are added to the registration flow.
4. **Data subject rights** — users can download their data and request account deletion from the Profile page; banking details are masked on display.

The platform is a React SPA backed by the Base44 BaaS SDK. All data access goes through `base44.entities.*` and `base44.auth.*`. There is no custom backend to modify; privacy controls are implemented at the client layer by selecting only the fields needed for each use-case and by adding UI controls for consent and data rights.

---

## Architecture

The changes are purely front-end. No new backend services are introduced. The architecture follows the existing pattern:

```
Browser (React SPA)
  │
  ├── Registration_Flow  (Register.jsx → CompleteProfile.jsx)
  │     ├── Display Name field  [NEW]
  │     ├── Privacy Notice link  [NEW]
  │     └── Consent checkbox  [NEW]
  │
  ├── Profile_Manager  (Profile.jsx)
  │     ├── Display Name editable field  [NEW]
  │     ├── Account number masking  [NEW]
  │     ├── Download My Data  [NEW]
  │     └── Delete My Account  [NEW]
  │
  ├── Messages_Feature  (Messages.jsx)
  │     └── Use display_name; strip subscription fields from user list  [CHANGE]
  │
  ├── Comment_Section  (CommentSection.jsx)
  │     └── Use display_name instead of full_name  [CHANGE]
  │
  ├── Leaderboard  (Leaderboard.jsx)
  │     └── Use display_name from XPEvent; strip subscription fields  [CHANGE]
  │
  ├── PrivacyNotice.jsx  [NEW PAGE]
  │
  └── Base44 SDK  (base44.auth.updateMe / base44.entities.*)
        └── Stores display_name, consent_record fields on User entity
```

### Key Architectural Decisions

- **Display name stored on the User entity** as a new `display_name` field alongside the existing `full_name`. This avoids breaking any existing admin or internal logic that relies on `full_name`.
- **Field selection at the call site** — the Messages page currently calls `base44.entities.User.list()` and receives all fields. The fix is to use a field-selection parameter (or post-filter on the client) to strip sensitive fields before they are used in the UI. Because Base44 does not expose a server-side field projection API in the client SDK, the client will explicitly omit subscription fields when building the conversation list.
- **Consent record stored on the User entity** as a `consent_record` JSON field containing `{ version, timestamp, ip_hint }`.
- **Account number masking** is a pure display-layer transformation — the raw value is still stored (needed for refunds by admin), but the Profile page renders only the last 4 digits.
- **Privacy Notice** is a static page (`/PrivacyNotice`) accessible without authentication.

---

## Components and Interfaces

### 1. DisplayNameField (shared UI component)

A reusable controlled input component used in both `Register.jsx` / `CompleteProfile.jsx` and `Profile.jsx`.

```jsx
// Props
{
  value: string,           // current display name
  onChange: (val: string) => void,
  defaultValue?: string,   // pre-populated from real name
  error?: string,          // validation error message
  disabled?: boolean,
}
```

Validation rules (enforced in the component and re-validated before save):
- Minimum 2 characters
- Maximum 30 characters
- Trimmed before validation

### 2. ConsentCheckbox (shared UI component)

```jsx
// Props
{
  checked: boolean,
  onChange: (checked: boolean) => void,
  privacyNoticeUrl: string,  // link rendered inside the label
  error?: string,
}
```

Renders: `[ ] I have read and agree to the [Privacy Notice].`

### 3. Registration_Flow changes (Register.jsx + CompleteProfile.jsx)

**Register.jsx** — adds:
- `display_name` field (pre-populated with `full_name`)
- `ConsentCheckbox` above the submit button
- Validation: consent must be checked; display name 2–30 chars
- Stores `display_name` in `sessionStorage` alongside existing pending registration data

**CompleteProfile.jsx** — adds:
- Reads `display_name` from `sessionStorage`
- Passes `display_name` and `consent_record` to `base44.auth.updateMe()`

```js
// consent_record shape saved to user profile
{
  version: "1.0",
  timestamp: new Date().toISOString(),
}
```

### 4. Profile_Manager changes (Profile.jsx)

New sections added to the existing form:

**Display Name section** (editable):
- Shows current `display_name`; falls back to `full_name` if empty
- Validates 2–30 chars on save
- On clear + save: reverts to `full_name`

**Banking Details masking**:
- Account number rendered as `**** **** ${last4}` when displaying
- The raw value is still used in the edit input so the user can update it

**Data Subject Rights section** (new Card at bottom of Profile):
- "Download My Data" button → calls `handleDownloadData()`
- "Delete My Account" button → opens `DeleteAccountDialog`

```js
// handleDownloadData — assembles a JSON blob from the current user object
function handleDownloadData(user) {
  const exportFields = {
    full_name: user.full_name,
    display_name: user.display_name,
    email: user.email,
    phone_number: user.phone_number,
    grade: user.grade,
    subscription_tier: user.subscription_tier,
    subscription_active: user.subscription_active,
    consent_record: user.consent_record,
    created_date: user.created_date,
  };
  const blob = new Blob([JSON.stringify(exportFields, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  // trigger download
}
```

**DeleteAccountDialog** — confirmation dialog:
- Warns deletion is permanent
- On confirm: calls `base44.auth.updateMe({ deleted: true })` then `base44.auth.logout()`
- On error: shows message with Information Officer email

### 5. Messages_Feature changes (Messages.jsx)

The current code uses `otherUser.full_name` in multiple places. Changes:

- Replace all `otherUser.full_name` references with `otherUser.display_name || otherUser.full_name`
- Replace `sender_name: user.full_name` in `sendMessageMutation` with `sender_name: user.display_name || user.full_name`
- Replace `recipient_name: selectedUser.full_name` with `selectedUser.display_name || selectedUser.full_name`
- When building the `conversations` list, explicitly exclude subscription fields from the `otherUser` object used in the UI:

```js
// Safe user projection — only fields needed for messaging
function toMessagingUser(u) {
  return {
    id: u.id,
    email: u.email,
    display_name: u.display_name || u.full_name,
    full_name: u.display_name || u.full_name,  // for avatar initials fallback
  };
}
```

The raw `allUsers` array from `base44.entities.User.list()` is mapped through `toMessagingUser` before being used anywhere in the component, ensuring subscription fields never reach the render layer.

### 6. Comment_Section changes (CommentSection.jsx)

- `author_name` written on comment creation: change from `user.full_name || 'Anonymous'` to `user.display_name || user.full_name || 'Anonymous'`
- Existing stored comments already have `author_name` baked in — no migration needed for historical data

### 7. Leaderboard changes (Leaderboard.jsx)

The leaderboard reads `user_name` from `XPEvent` records. XPEvent records are written by the `trackVideoView` function. Changes:

- When XP events are written (in `trackVideoView` or wherever XP is awarded), use `display_name` instead of `full_name` for the `user_name` field
- In the Leaderboard component, the existing fallback `entry.user_email.split('@')[0]` remains as a last resort
- No subscription fields are present in XPEvent records, so no stripping is needed there

### 8. PrivacyNotice page (new)

A new static page at `/PrivacyNotice` containing the full POPI-compliant privacy notice. Sections:

1. Who we are / Information Officer contact
2. What personal information we collect
3. Why we collect it (purpose)
4. Legal basis under POPI Act
5. How long we retain data (retention periods)
6. Who we share data with
7. Your rights (access, correction, deletion, objection)
8. How to exercise your rights
9. Cookies and analytics
10. Changes to this notice (version + date)

The page is added to `pages.config.js` and is accessible without authentication.

---

## Data Models

### User entity — new fields

The following fields are added to the existing User entity managed by Base44:

| Field | Type | Description |
|---|---|---|
| `display_name` | `string` | Pseudonym shown in public-facing areas. Max 30 chars. Falls back to `full_name` if empty. |
| `consent_record` | `object` | `{ version: string, timestamp: ISO8601 }` — records when and which version of the Privacy Notice was accepted. |

Existing fields that are **not** changed but whose usage is restricted:

| Field | Restriction |
|---|---|
| `subscription_active` | Only rendered on the user's own Profile page and Admin views. Stripped from Messages user list. |
| `subscription_tier` | Same as above. |
| `subscription_end_date` | Same as above. |
| `trial_end_date` | Same as above. |
| `account_number` | Masked to last 4 digits on Profile display. Never rendered outside Profile. |
| `bank_name`, `account_holder`, `account_type` | Only rendered on the user's own Profile page. |

### XPEvent entity — field usage change

| Field | Change |
|---|---|
| `user_name` | Written with `display_name` (falling back to `full_name`) instead of always `full_name`. |

### Message entity — field usage change

| Field | Change |
|---|---|
| `sender_name` | Written with `display_name || full_name` |
| `recipient_name` | Written with `display_name || full_name` |

### Comment entity — field usage change

| Field | Change |
|---|---|
| `author_name` | Written with `display_name || full_name || 'Anonymous'` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Display name validation rejects out-of-range lengths

*For any* string submitted as a display name, the validation function SHALL reject it if and only if its trimmed length is less than 2 or greater than 30 characters, and SHALL accept it otherwise.

**Validates: Requirements 1.4, 2.3**

---

### Property 2: Display name fallback to real name

*For any* user whose `display_name` field is empty or null, the `resolveDisplayName` helper SHALL return the user's `full_name`.

**Validates: Requirements 1.3, 2.5**

---

### Property 3: Messaging user projection strips subscription fields

*For any* user object returned by the Base44 user list, applying `toMessagingUser` SHALL produce an object that contains none of the fields `subscription_active`, `subscription_tier`, `subscription_end_date`, or `trial_end_date`.

**Validates: Requirements 4.1, 4.3**

---

### Property 4: Account number masking preserves last 4 digits

*For any* account number string of 4 or more characters, the `maskAccountNumber` function SHALL return a string ending with the original last 4 characters and containing no other digits from the original number.

**Validates: Requirements 7.1**

---

### Property 5: Data export contains required fields and no extra sensitive fields

*For any* user object, the `buildDataExport` function SHALL produce an object that contains all of `full_name`, `display_name`, `email`, `phone_number`, `grade`, `subscription_tier`, `subscription_active`, `consent_record`, and `created_date`, and SHALL NOT contain `account_number`, `account_holder`, `bank_name`, or `account_type`.

**Validates: Requirements 6.2**

---

### Property 6: Consent record is well-formed after registration

*For any* completed registration where the user checked the consent checkbox, the stored `consent_record` SHALL be an object containing a non-empty `version` string and a valid ISO 8601 `timestamp` string.

**Validates: Requirements 5.4**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Display name validation fails (too short / too long) | Inline error message below the field; form submission blocked |
| Consent checkbox not checked on registration submit | Error message: "Please read and accept the Privacy Notice to continue"; submission blocked |
| `base44.auth.updateMe` fails on profile save | `toast.error` with the error message; form remains editable |
| Account deletion API call fails | Dialog stays open; error message shown with Information Officer email (`privacy@princemathacademy.co.za`) |
| Data download — user object missing fields | Missing fields are omitted from the export JSON; no crash |
| `display_name` not yet set on existing users | All display-name resolution uses `display_name || full_name` fallback; no breaking change for existing accounts |

---

## Testing Strategy

### Unit Tests

Unit tests cover specific examples and edge cases for the pure utility functions introduced by this feature:

- `validateDisplayName(value)` — test boundary values: 1 char (reject), 2 chars (accept), 30 chars (accept), 31 chars (reject), empty string (reject), whitespace-only (reject), exactly 30 chars with leading/trailing spaces (trimmed to ≤30, accept or reject accordingly)
- `resolveDisplayName(user)` — test: user with `display_name` set returns it; user with empty `display_name` returns `full_name`; user with null `display_name` returns `full_name`
- `toMessagingUser(user)` — test: output contains `id`, `email`, `display_name`; output does NOT contain `subscription_active`, `subscription_tier`, `subscription_end_date`, `trial_end_date`, `account_number`
- `maskAccountNumber(accountNumber)` — test: `"1234567890"` → `"**** **** 7890"`; `"1234"` → `"**** 1234"`; `""` → `""`; `null` → `""`
- `buildDataExport(user)` — test: all required fields present; banking fields absent
- `buildConsentRecord(version)` — test: returns object with correct `version` and a parseable ISO timestamp

### Property-Based Tests

Property-based tests use [fast-check](https://github.com/dubzzz/fast-check) (JavaScript) to verify universal properties across generated inputs. Each test runs a minimum of 100 iterations.

**Property 1 — Display name validation rejects out-of-range lengths**
```
// Feature: user-privacy-popi-compliance, Property 1: display name validation rejects out-of-range lengths
fc.assert(fc.property(
  fc.string(),
  (s) => {
    const trimmed = s.trim();
    const result = validateDisplayName(s);
    if (trimmed.length < 2 || trimmed.length > 30) {
      return result.valid === false;
    } else {
      return result.valid === true;
    }
  }
), { numRuns: 200 });
```

**Property 2 — Display name fallback to real name**
```
// Feature: user-privacy-popi-compliance, Property 2: display name fallback to real name
fc.assert(fc.property(
  fc.record({ full_name: fc.string({ minLength: 1 }), display_name: fc.oneof(fc.constant(null), fc.constant(''), fc.constant(undefined)) }),
  (user) => resolveDisplayName(user) === user.full_name
), { numRuns: 100 });
```

**Property 3 — Messaging user projection strips subscription fields**
```
// Feature: user-privacy-popi-compliance, Property 3: messaging user projection strips subscription fields
const SENSITIVE = ['subscription_active', 'subscription_tier', 'subscription_end_date', 'trial_end_date'];
fc.assert(fc.property(
  fc.record({
    id: fc.string(),
    email: fc.emailAddress(),
    full_name: fc.string(),
    display_name: fc.option(fc.string()),
    subscription_active: fc.boolean(),
    subscription_tier: fc.option(fc.string()),
    subscription_end_date: fc.option(fc.string()),
    trial_end_date: fc.option(fc.string()),
  }),
  (user) => {
    const projected = toMessagingUser(user);
    return SENSITIVE.every(field => !(field in projected));
  }
), { numRuns: 200 });
```

**Property 4 — Account number masking preserves last 4 digits**
```
// Feature: user-privacy-popi-compliance, Property 4: account number masking preserves last 4 digits
fc.assert(fc.property(
  fc.string({ minLength: 4, maxLength: 20 }).filter(s => /^\d+$/.test(s)),
  (accountNumber) => {
    const masked = maskAccountNumber(accountNumber);
    const last4 = accountNumber.slice(-4);
    return masked.endsWith(last4) && !masked.slice(0, -4).includes(accountNumber.slice(0, -4).replace(/\D/g, ''));
  }
), { numRuns: 200 });
```

**Property 5 — Data export contains required fields and no sensitive banking fields**
```
// Feature: user-privacy-popi-compliance, Property 5: data export contains required fields and no extra sensitive fields
const REQUIRED = ['full_name', 'display_name', 'email', 'phone_number', 'grade', 'subscription_tier', 'subscription_active', 'consent_record', 'created_date'];
const EXCLUDED = ['account_number', 'account_holder', 'bank_name', 'account_type'];
fc.assert(fc.property(
  fc.record({
    full_name: fc.string(),
    display_name: fc.option(fc.string()),
    email: fc.emailAddress(),
    phone_number: fc.option(fc.string()),
    grade: fc.option(fc.string()),
    subscription_tier: fc.option(fc.string()),
    subscription_active: fc.option(fc.boolean()),
    consent_record: fc.option(fc.record({ version: fc.string(), timestamp: fc.string() })),
    created_date: fc.option(fc.string()),
    account_number: fc.option(fc.string()),
    account_holder: fc.option(fc.string()),
    bank_name: fc.option(fc.string()),
    account_type: fc.option(fc.string()),
  }),
  (user) => {
    const exported = buildDataExport(user);
    const hasRequired = REQUIRED.every(f => f in exported);
    const hasNoExcluded = EXCLUDED.every(f => !(f in exported));
    return hasRequired && hasNoExcluded;
  }
), { numRuns: 200 });
```

**Property 6 — Consent record is well-formed after registration**
```
// Feature: user-privacy-popi-compliance, Property 6: consent record is well-formed after registration
fc.assert(fc.property(
  fc.string({ minLength: 1 }),  // privacy notice version
  (version) => {
    const record = buildConsentRecord(version);
    return (
      typeof record.version === 'string' &&
      record.version.length > 0 &&
      typeof record.timestamp === 'string' &&
      !isNaN(Date.parse(record.timestamp))
    );
  }
), { numRuns: 100 });
```

### Integration / Smoke Tests

These are example-based tests that verify wiring and UI behaviour:

- **Registration consent gate**: submitting the registration form without checking the consent checkbox shows an error and does not call `base44.auth.updateMe`
- **Profile display name persistence**: saving a new display name calls `base44.auth.updateMe` with the correct `display_name` value
- **Profile display name clear**: clearing the display name field and saving calls `base44.auth.updateMe` with `display_name` equal to `full_name`
- **Privacy Notice page**: navigating to `/PrivacyNotice` renders the page without authentication
- **Delete account dialog**: confirming deletion calls `base44.auth.updateMe` with `{ deleted: true }` and then calls `base44.auth.logout`
- **Messages subscription field absence**: the conversations list rendered by Messages.jsx does not contain any element with a subscription badge or tier text for other users
