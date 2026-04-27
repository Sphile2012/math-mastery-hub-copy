# Design Document: Admin Access Management

## Overview

This feature formalises and hardens the admin access management system for **Prince Math Academy**. The platform designates a single, immutable admin identity — `lusindisomabandla72@gmail.com` — that holds full control over content management, user management, subscription management, and system configuration. The design extends the existing role-based check (`user.role === 'admin'`) with a defence-in-depth approach: a hardcoded email allowlist enforced at every layer (backend functions, frontend routing, and UI rendering), combined with audit logging and privilege-escalation monitoring.

The system is built on the base44 platform (Deno/TypeScript backend functions, React/Vite frontend). All admin-sensitive operations are gated by server-side identity verification — the frontend role check is a UX convenience only; the backend is the authoritative enforcement point.

---

## Architecture

```mermaid
graph TD
    subgraph Frontend ["Frontend (React/Vite)"]
        A[AuthContext] -->|user object| B[AdminRoute Guard]
        B -->|allowed| C[Admin Pages]
        B -->|denied| D[Access Denied UI]
        C --> C1[AdminUpload / Content Mgmt]
        C --> C2[User Management]
        C --> C3[Subscription Management]
        C --> C4[Admin Dashboard]
    end

    subgraph Backend ["Backend (base44 / Deno)"]
        E[isAdmin Middleware Helper]
        F[getAdminStats]
        G[validateVideoUpload]
        H[manageUsers]
        I[manageSubscriptions]
        J[auditLog]
    end

    subgraph DataLayer ["Data Layer (base44 Entities)"]
        K[(User Entity)]
        L[(Video Entity)]
        M[(AuditLog Entity)]
    end

    C1 -->|invoke| G
    C4 -->|invoke| F
    C2 -->|invoke| H
    C3 -->|invoke| I

    E --> K
    F --> E
    G --> E
    H --> E
    I --> E

    F --> L
    F --> K
    G --> L
    H --> K
    I --> K
    E --> J
    J --> M
```

---

## Sequence Diagrams

### Admin Authentication Flow

```mermaid
sequenceDiagram
    participant Browser
    participant AuthContext
    participant base44Auth as base44.auth
    participant AdminRoute
    participant AdminPage

    Browser->>AuthContext: mount / page load
    AuthContext->>base44Auth: me()
    base44Auth-->>AuthContext: { email, role, ... }
    AuthContext-->>Browser: user state updated

    Browser->>AdminRoute: navigate to /AdminUpload
    AdminRoute->>AuthContext: useAuth() → user
    alt user.role === 'admin' AND user.email === ADMIN_EMAIL
        AdminRoute-->>AdminPage: render <Outlet />
    else
        AdminRoute-->>Browser: render <AccessDenied />
    end
```

### Admin Backend Function Call Flow

```mermaid
sequenceDiagram
    participant Frontend
    participant BackendFn as Backend Function
    participant isAdminHelper as isAdmin()
    participant base44Auth as base44.auth.me()
    participant Entity as base44 Entity
    participant AuditLog

    Frontend->>BackendFn: invoke(functionName, payload)
    BackendFn->>base44Auth: me()
    base44Auth-->>BackendFn: user | null
    BackendFn->>isAdminHelper: isAdmin(user)
    alt user exists AND role === 'admin' AND email === ADMIN_EMAIL
        isAdminHelper-->>BackendFn: true
        BackendFn->>Entity: perform operation
        Entity-->>BackendFn: result
        BackendFn->>AuditLog: log success
        BackendFn-->>Frontend: 200 { success: true, data }
    else
        isAdminHelper-->>BackendFn: false
        BackendFn->>AuditLog: log unauthorised attempt
        BackendFn-->>Frontend: 403 { error: 'Forbidden' }
    end
```

### Privilege Escalation Attempt Detection

```mermaid
sequenceDiagram
    participant Attacker
    participant BackendFn as Any Admin Function
    participant isAdminHelper as isAdmin()
    participant AuditLog
    participant Monitor as Monitoring

    Attacker->>BackendFn: invoke with manipulated token
    BackendFn->>isAdminHelper: isAdmin(user)
    isAdminHelper-->>BackendFn: false (email mismatch)
    BackendFn->>AuditLog: log { type: 'UNAUTHORISED_ADMIN_ATTEMPT', email, ip, timestamp }
    AuditLog-->>Monitor: alert if threshold exceeded
    BackendFn-->>Attacker: 403 Forbidden
```

---

## Components and Interfaces

### Component 1: `isAdmin` Helper (Backend)

**Purpose**: Single source of truth for admin identity verification across all backend functions.

**Interface**:
```typescript
interface AdminVerificationResult {
  allowed: boolean;
  reason?: string;
}

function isAdmin(user: User | null): AdminVerificationResult
```

**Responsibilities**:
- Verify `user` is not null
- Verify `user.role === 'admin'`
- Verify `user.email === ADMIN_EMAIL` (hardcoded constant)
- Return structured result with denial reason for audit logging

---

### Component 2: `AdminRoute` Guard (Frontend)

**Purpose**: Prevents non-admin users from rendering any admin page component.

**Interface**:
```typescript
interface AdminRouteProps {
  children?: React.ReactNode;
}

function AdminRoute(props: AdminRouteProps): JSX.Element
```

**Responsibilities**:
- Read `user` from `AuthContext`
- Check `user.role === 'admin'` AND `user.email === ADMIN_EMAIL`
- Render `<Outlet />` if authorised, `<AccessDenied />` otherwise
- Show loading spinner while `isLoadingAuth` is true

---

### Component 3: `getAdminStats` Function (Backend)

**Purpose**: Returns aggregated platform statistics for the admin dashboard.

**Interface**:
```typescript
interface AdminStats {
  totalVideos: number;
  totalStudents: number;
  totalViews: number;
  avgViewsPerVideo: number;
  activeSubscriptions: number;
  gradeDistribution: Record<string, number>;
  tierDistribution: Record<string, number>;
  topVideos: Array<{ id: string; title: string; views: number; grade: string }>;
}

// HTTP: GET /functions/getAdminStats
// Response: { success: true, stats: AdminStats }
```

---

### Component 4: `validateVideoUpload` Function (Backend)

**Purpose**: Validates admin identity and input before a video record is created.

**Interface**:
```typescript
interface VideoUploadPayload {
  title: string;
  grade: 'Grade 10' | 'Grade 11' | 'Grade 12';
  tier: 'Standard' | 'Premium';
}

// HTTP: POST /functions/validateVideoUpload
// Body: VideoUploadPayload
// Response: { success: true, message: string, uploader: string }
```

---

### Component 5: `manageUsers` Function (Backend — new)

**Purpose**: Handles soft-delete and restore operations on student accounts.

**Interface**:
```typescript
interface ManageUsersPayload {
  action: 'remove' | 'restore';
  userId: string;
}

// HTTP: POST /functions/manageUsers
// Body: ManageUsersPayload
// Response: { success: true, userId: string, action: string }
```

---

### Component 6: `manageSubscriptions` Function (Backend — new)

**Purpose**: Allows the admin to manually activate or deactivate student subscriptions.

**Interface**:
```typescript
interface ManageSubscriptionsPayload {
  action: 'activate' | 'deactivate';
  userId: string;
  subscriptionEndDate?: string; // ISO 8601, required for 'activate'
}

// HTTP: POST /functions/manageSubscriptions
// Body: ManageSubscriptionsPayload
// Response: { success: true, userId: string, subscriptionActive: boolean }
```

---

## Data Models

### User Entity (existing, extended)

```typescript
interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'student';
  is_deleted: boolean;           // soft-delete flag
  deleted_at?: string;           // ISO 8601 timestamp
  subscription_active: boolean;
  subscription_end_date?: string;
  trial_end_date?: string;
  created_date: string;
}
```

**Validation Rules**:
- `role` must be one of `['admin', 'student']`
- Only the admin identity (`ADMIN_EMAIL`) may have `role === 'admin'`
- `is_deleted` defaults to `false`; set to `true` on soft-delete

---

### Video Entity (existing)

```typescript
interface Video {
  id: string;
  title: string;
  description?: string;
  grade: 'Grade 10' | 'Grade 11' | 'Grade 12';
  tier: 'Standard' | 'Premium';
  topic?: string;
  duration?: string;
  video_url?: string;
  thumbnail_url?: string;
  views: number;
  is_deleted: boolean;           // soft-delete flag
  deleted_at?: string;
  created_date: string;
}
```

---

### AuditLog Entity (new)

```typescript
interface AuditLog {
  id: string;
  event_type: 'ADMIN_ACTION' | 'UNAUTHORISED_ADMIN_ATTEMPT' | 'PRIVILEGE_ESCALATION_ATTEMPT';
  actor_email: string;
  actor_id?: string;
  action: string;               // e.g. 'DELETE_VIDEO', 'REMOVE_USER'
  target_id?: string;           // entity ID affected
  target_type?: string;         // 'Video' | 'User' | 'Subscription'
  ip_address?: string;
  success: boolean;
  error_message?: string;
  created_date: string;
}
```

---

## Algorithmic Pseudocode

### Admin Identity Verification

```pascal
FUNCTION isAdmin(user)
  INPUT: user (User | null)
  OUTPUT: AdminVerificationResult

  CONSTANT ADMIN_EMAIL ← 'lusindisomabandla72@gmail.com'

  IF user = null THEN
    RETURN { allowed: false, reason: 'No authenticated user' }
  END IF

  IF user.role ≠ 'admin' THEN
    RETURN { allowed: false, reason: 'Role is not admin' }
  END IF

  IF user.email ≠ ADMIN_EMAIL THEN
    RETURN { allowed: false, reason: 'Email not in admin allowlist' }
  END IF

  RETURN { allowed: true }
END FUNCTION
```

**Preconditions:**
- `user` parameter is provided (may be null)
- `ADMIN_EMAIL` constant is set at module level and never derived from runtime input

**Postconditions:**
- Returns `{ allowed: true }` if and only if all three checks pass
- Returns `{ allowed: false, reason }` for any failing check
- No side effects; pure function

---

### Backend Function Request Handler Pattern

```pascal
PROCEDURE handleAdminRequest(req, operationFn)
  INPUT: req (HTTP Request), operationFn (function to execute if authorised)
  OUTPUT: HTTP Response

  BEGIN
    user ← base44.auth.me(req)
    result ← isAdmin(user)

    IF result.allowed = false THEN
      auditLog({
        event_type: 'UNAUTHORISED_ADMIN_ATTEMPT',
        actor_email: user?.email OR 'anonymous',
        action: req.url,
        success: false,
        error_message: result.reason
      })
      RETURN Response.json({ error: 'Forbidden' }, { status: 403 })
    END IF

    payload ← await req.json()
    operationResult ← await operationFn(payload, base44)

    auditLog({
      event_type: 'ADMIN_ACTION',
      actor_email: user.email,
      action: operationResult.action,
      target_id: operationResult.targetId,
      success: true
    })

    RETURN Response.json({ success: true, data: operationResult.data })
  END
END PROCEDURE
```

**Preconditions:**
- `req` is a valid HTTP request with auth token in headers
- `operationFn` is a pure async function that does not perform its own auth checks

**Postconditions:**
- Every request (authorised or not) produces an audit log entry
- 403 is returned before `operationFn` is ever called for unauthorised requests
- `operationFn` is called at most once per request

**Loop Invariants:** N/A (no loops in this procedure)

---

### Soft-Delete Algorithm

```pascal
PROCEDURE softDelete(entityType, entityId, base44)
  INPUT: entityType ('Video' | 'User'), entityId (string), base44 (client)
  OUTPUT: updated entity record

  BEGIN
    entity ← await base44.asServiceRole.entities[entityType].get(entityId)

    IF entity = null THEN
      THROW Error('Entity not found: ' + entityId)
    END IF

    IF entity.is_deleted = true THEN
      THROW Error('Entity already deleted')
    END IF

    updated ← await base44.asServiceRole.entities[entityType].update(entityId, {
      is_deleted: true,
      deleted_at: new Date().toISOString()
    })

    RETURN updated
  END
END PROCEDURE
```

**Preconditions:**
- `entityId` is a valid, existing entity ID
- Caller has already passed `isAdmin()` check

**Postconditions:**
- `entity.is_deleted === true`
- `entity.deleted_at` is set to current timestamp
- Entity is no longer returned in student-facing list queries (filtered by `is_deleted: false`)
- Original data is preserved in the database

---

### Subscription Management Algorithm

```pascal
PROCEDURE manageSubscription(userId, action, subscriptionEndDate, base44)
  INPUT: userId (string), action ('activate' | 'deactivate'), subscriptionEndDate (string | undefined)
  OUTPUT: updated User record

  BEGIN
    user ← await base44.asServiceRole.entities.User.get(userId)

    IF user = null THEN
      THROW Error('User not found')
    END IF

    IF user.role = 'admin' THEN
      THROW Error('Cannot modify admin subscription')
    END IF

    IF action = 'activate' THEN
      IF subscriptionEndDate = undefined THEN
        THROW Error('subscriptionEndDate required for activation')
      END IF
      updated ← await base44.asServiceRole.entities.User.update(userId, {
        subscription_active: true,
        subscription_end_date: subscriptionEndDate
      })
    ELSE IF action = 'deactivate' THEN
      updated ← await base44.asServiceRole.entities.User.update(userId, {
        subscription_active: false
      })
    END IF

    RETURN updated
  END
END PROCEDURE
```

**Preconditions:**
- `userId` refers to an existing, non-admin user
- `action` is one of `['activate', 'deactivate']`
- If `action === 'activate'`, `subscriptionEndDate` is a valid ISO 8601 date string in the future

**Postconditions:**
- For `activate`: `user.subscription_active === true` and `user.subscription_end_date` is set
- For `deactivate`: `user.subscription_active === false`
- Admin accounts are never modified by this function

---

## Key Functions with Formal Specifications

### `isAdmin(user)`

```typescript
function isAdmin(user: User | null): AdminVerificationResult
```

**Preconditions:**
- `ADMIN_EMAIL` constant is defined and non-empty at module scope
- Function is called after `base44.auth.me()` resolves

**Postconditions:**
- `result.allowed === true` ⟺ `user !== null && user.role === 'admin' && user.email === ADMIN_EMAIL`
- `result.reason` is defined when `result.allowed === false`
- No mutations to `user` object

---

### `AdminRoute` component

```typescript
function AdminRoute(): JSX.Element
```

**Preconditions:**
- Component is rendered inside `<AuthProvider>` and `<Router>`
- `useAuth()` returns a valid context

**Postconditions:**
- If `isLoadingAuth === true`: renders loading spinner
- If `user.role === 'admin' && user.email === ADMIN_EMAIL`: renders `<Outlet />`
- Otherwise: renders `<AccessDenied />` — no admin content is ever mounted for non-admin users

---

### `validateVideoUpload` backend function

```typescript
// POST /functions/validateVideoUpload
// Body: { title: string, grade: string, tier: string }
```

**Preconditions:**
- Request contains valid auth token
- Body is valid JSON

**Postconditions:**
- Returns 403 if `isAdmin(user).allowed === false`
- Returns 400 if `title`, `grade`, or `tier` are missing or invalid
- Returns 200 `{ success: true }` only when all checks pass
- No Video entity is created by this function (creation is handled by the frontend entity call)

---

## Example Usage

### Frontend: Protecting an Admin Route

```typescript
// src/components/AdminRoute.tsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';

const ADMIN_EMAIL = 'lusindisomabandla72@gmail.com';

export default function AdminRoute() {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return <div className="fixed inset-0 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
    </div>;
  }

  if (!user || user.role !== 'admin' || user.email !== ADMIN_EMAIL) {
    return <AccessDenied />;
  }

  return <Outlet />;
}
```

### Backend: Shared `isAdmin` Helper

```typescript
// base44/functions/_shared/isAdmin.ts
const ADMIN_EMAIL = 'lusindisomabandla72@gmail.com';

export function isAdmin(user: any): { allowed: boolean; reason?: string } {
  if (!user) return { allowed: false, reason: 'No authenticated user' };
  if (user.role !== 'admin') return { allowed: false, reason: 'Role is not admin' };
  if (user.email !== ADMIN_EMAIL) return { allowed: false, reason: 'Email not in admin allowlist' };
  return { allowed: true };
}
```

### Backend: Using the Helper in a Function

```typescript
// base44/functions/manageUsers/entry.ts
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { isAdmin } from '../_shared/isAdmin.ts';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  const check = isAdmin(user);

  if (!check.allowed) {
    // Log the attempt before returning
    await logUnauthorisedAttempt(base44, user, req.url, check.reason);
    return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
  }

  const { action, userId } = await req.json();
  // ... perform operation
});
```

### Frontend: Checking Admin Status in a Component

```typescript
// Inside any admin component
const { user } = useAuth();
const ADMIN_EMAIL = 'lusindisomabandla72@gmail.com';

const isAdminUser = user?.role === 'admin' && user?.email === ADMIN_EMAIL;

if (!isAdminUser) {
  return <AccessDenied />;
}
```

---

## Correctness Properties

1. **Admin Exclusivity**: For all users `u` in the system, `u.role === 'admin'` implies `u.email === 'lusindisomabandla72@gmail.com'`. No other email address can hold the admin role.

2. **Backend Enforcement**: For all HTTP requests to admin backend functions, a 403 response is returned if and only if `isAdmin(user).allowed === false`. The frontend role check is never the sole enforcement point.

3. **Audit Completeness**: For every request to an admin function (authorised or not), exactly one `AuditLog` record is created before the response is returned.

4. **Soft-Delete Reversibility**: For all soft-deleted entities `e`, `e.is_deleted === true` implies the original data fields are unchanged and `e` can be restored by setting `is_deleted = false`.

5. **Subscription Guard**: For all users `u`, `manageSubscription` will not modify `u` if `u.role === 'admin'`.

6. **No Privilege Escalation via API**: No backend function accepts a `role` field in its request body that would be written to the User entity. Role assignment is only possible through the base44 service-role client, which is inaccessible to end users.

---

## Error Handling

### Scenario 1: Unauthenticated Request to Admin Function

**Condition**: Request arrives with no auth token or an expired token; `base44.auth.me()` returns null.
**Response**: `403 { error: 'Forbidden: Admin access required' }`
**Recovery**: Client redirects to login page.

### Scenario 2: Authenticated Non-Admin Attempts Admin Route

**Condition**: A student user navigates directly to `/AdminUpload`.
**Response**: Frontend `AdminRoute` renders `<AccessDenied />` component; no admin data is fetched.
**Recovery**: User is shown a clear "Access Denied" message with a link back to the home page.

### Scenario 3: Role Spoofing Attempt

**Condition**: A user manipulates their local state or token to claim `role: 'admin'` but their email is not `ADMIN_EMAIL`.
**Response**: Backend `isAdmin()` check fails on the email comparison; 403 returned. Audit log entry created with `event_type: 'UNAUTHORISED_ADMIN_ATTEMPT'`.
**Recovery**: Attempt is logged; no data is modified.

### Scenario 4: Soft-Delete of Already-Deleted Entity

**Condition**: Admin attempts to delete an entity that is already soft-deleted.
**Response**: `400 { error: 'Entity already deleted' }`
**Recovery**: Admin is shown an error toast; the entity list is refreshed.

### Scenario 5: Subscription Activation Without End Date

**Condition**: `manageSubscriptions` called with `action: 'activate'` but no `subscriptionEndDate`.
**Response**: `400 { error: 'subscriptionEndDate required for activation' }`
**Recovery**: Frontend form validation prevents this; backend returns 400 as a safety net.

---

## Testing Strategy

### Unit Testing Approach

Test the `isAdmin` helper in isolation with all boundary cases:
- `null` user → `{ allowed: false }`
- User with `role: 'student'` → `{ allowed: false }`
- User with `role: 'admin'` but wrong email → `{ allowed: false }`
- User with correct email but `role: 'student'` → `{ allowed: false }`
- User with correct email and `role: 'admin'` → `{ allowed: true }`

Test `AdminRoute` component with mocked `AuthContext`:
- Loading state renders spinner
- Non-admin user renders `<AccessDenied />`
- Admin user renders `<Outlet />`

### Property-Based Testing Approach

**Property Test Library**: fast-check

**Property 1 — Admin Exclusivity**:
For any randomly generated user object where `email !== ADMIN_EMAIL`, `isAdmin(user).allowed` must always be `false`, regardless of the `role` field value.

**Property 2 — Soft-Delete Idempotency**:
Calling soft-delete on an already-deleted entity always returns an error; the entity's `deleted_at` timestamp is never overwritten.

**Property 3 — Audit Log Completeness**:
For any request payload (valid or malformed), the audit log count increases by exactly 1 after each call to any admin function.

### Integration Testing Approach

- Invoke `getAdminStats` with a valid admin token → expect 200 with stats shape
- Invoke `getAdminStats` with a student token → expect 403
- Invoke `validateVideoUpload` with missing `grade` → expect 400
- Invoke `manageUsers` with `action: 'remove'` on a valid student → expect 200 and `is_deleted: true` on the user record
- Invoke `manageSubscriptions` with `action: 'activate'` and a future end date → expect `subscription_active: true`

---

## Security Considerations

- **Hardcoded Allowlist**: `ADMIN_EMAIL` is a compile-time constant in both frontend and backend. It is never read from a database, environment variable, or request payload, eliminating runtime injection vectors.
- **Defence in Depth**: Admin identity is verified at three layers — frontend route guard, frontend component render check, and backend function handler — so a bypass at one layer does not grant access.
- **Service Role Isolation**: Sensitive operations (listing all users, updating roles) use `base44.asServiceRole`, which is only available server-side and cannot be called from the browser.
- **No Role Promotion via API**: No public-facing function accepts a `role` field for user updates. Role changes can only be made through the base44 admin console or service-role operations within verified admin functions.
- **Audit Trail**: Every admin action and every failed admin attempt is recorded in the `AuditLog` entity with actor email, timestamp, and action type, enabling post-incident forensics.
- **Token Integrity**: Auth token validation is delegated to `base44.auth.me()`, which verifies the token server-side. The frontend never trusts locally stored role claims without a fresh server verification.

---

## Performance Considerations

- `getAdminStats` performs two parallel entity list calls (`Promise.all`) to minimise latency. Under normal conditions (< 10,000 records) this should resolve within 1–2 seconds.
- Admin pages use React Query with appropriate `staleTime` to avoid redundant refetches during a session.
- Audit log writes are fire-and-forget (non-blocking) for the main response path to avoid adding latency to admin operations.
- Soft-deleted entities are filtered at the query level (`is_deleted: false`) rather than in application code to leverage base44's indexed filtering.

---

## Dependencies

| Dependency | Version | Purpose |
|---|---|---|
| `@base44/sdk` | `0.8.23` | Backend auth, entity CRUD, function invocation |
| `@tanstack/react-query` | existing | Frontend data fetching and cache invalidation |
| `react-router-dom` | existing | Route-level admin guard (`<AdminRoute>`) |
| `sonner` | existing | Toast notifications for admin actions |
| `fast-check` | to be added | Property-based testing of `isAdmin` and related logic |
