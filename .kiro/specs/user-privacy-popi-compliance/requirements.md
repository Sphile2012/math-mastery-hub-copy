# Requirements Document

## Introduction

This feature introduces user privacy protections and POPI Act (Protection of Personal Information Act, Act 4 of 2013) compliance for Prince Math Academy. The platform currently exposes users' real names in the messaging system, displays subscription status in ways that could reveal personal information, and collects personal data without explicit consent disclosures. This feature addresses three core concerns:

1. **Subscription privacy** — no user should be able to determine whether another user has an active subscription.
2. **Display name / pseudonym** — users may choose a username/display name during registration and profile setup, so their real name is not exposed in chat, comments, or leaderboards.
3. **POPI Act compliance** — the platform must obtain informed consent for data collection, provide a privacy notice, allow users to access and delete their personal data, and handle personal information lawfully.

## Glossary

- **Platform**: The Prince Math Academy web application.
- **User**: A registered learner who has created an account on the Platform.
- **Display_Name**: A pseudonym chosen by the User that is shown in public-facing areas (chat, comments, leaderboards) instead of the User's real name.
- **Real_Name**: The User's legal full name as provided during registration or obtained from the OAuth provider (e.g., Google).
- **Subscription_Status**: Whether a User currently holds an active paid subscription or trial.
- **Privacy_Notice**: A document describing what personal information is collected, why it is collected, how it is stored, and the User's rights under the POPI Act.
- **Consent_Record**: A timestamped record that a User has read and accepted the Privacy Notice.
- **Data_Subject_Request**: A formal request by a User to access, correct, or delete their personal information.
- **Profile_Manager**: The component responsible for reading and writing User profile data.
- **Registration_Flow**: The sequence of screens a new User completes to create an account (Register → CompleteProfile).
- **Messages_Feature**: The in-app direct messaging system on the Messages page.
- **Comment_Section**: The per-video comment and Q&A component.
- **Leaderboard**: The ranked list of students shown on the Student Dashboard.
- **Admin**: A platform operator with elevated privileges (identified by the admin email or `role: 'admin'`).

---

## Requirements

### Requirement 1: Display Name Selection During Registration

**User Story:** As a new User, I want to choose a display name (username/pseudonym) during registration, so that my real name is not visible to other users in chat, comments, or leaderboards.

#### Acceptance Criteria

1. WHEN a User completes the Registration_Flow, THE Registration_Flow SHALL present a "Display Name" field that the User can fill in.
2. THE Registration_Flow SHALL pre-populate the Display Name field with the User's Real_Name as a default value, allowing the User to change it before submitting.
3. IF a User submits the Registration_Flow without entering a Display Name, THEN THE Registration_Flow SHALL use the User's Real_Name as the Display_Name.
4. WHEN a User submits a Display Name that is fewer than 2 characters or more than 30 characters, THE Registration_Flow SHALL display a validation error and prevent submission.
5. THE Profile_Manager SHALL store the Display_Name as a separate field from the Real_Name in the User's profile record.
6. WHEN a User completes the CompleteProfile step, THE Profile_Manager SHALL persist the Display_Name chosen during registration.

---

### Requirement 2: Display Name Management in Profile

**User Story:** As a registered User, I want to update my display name at any time from my profile page, so that I can control what name other users see.

#### Acceptance Criteria

1. WHEN a User visits the Profile page, THE Profile_Manager SHALL display the current Display_Name in an editable field.
2. WHEN a User saves a new Display_Name on the Profile page, THE Profile_Manager SHALL update the stored Display_Name and confirm the change with a success notification.
3. WHEN a User submits a Display_Name that is fewer than 2 characters or more than 30 characters, THE Profile_Manager SHALL display a validation error and prevent the save.
4. THE Profile_Manager SHALL display the User's Real_Name and email address as read-only fields, separate from the editable Display_Name field.
5. WHEN a User clears the Display_Name field and saves, THE Profile_Manager SHALL revert the Display_Name to the User's Real_Name.

---

### Requirement 3: Display Name Usage in Public-Facing Features

**User Story:** As a User, I want my Display_Name (not my real name) to appear in all public-facing areas of the Platform, so that other users cannot identify me by my legal name.

#### Acceptance Criteria

1. WHEN a message is displayed in the Messages_Feature, THE Messages_Feature SHALL show the sender's Display_Name instead of the sender's Real_Name.
2. WHEN a User's avatar or name is shown in the conversations list of the Messages_Feature, THE Messages_Feature SHALL show the Display_Name.
3. WHEN a comment or question is displayed in the Comment_Section, THE Comment_Section SHALL show the commenter's Display_Name instead of the Real_Name.
4. WHEN a User appears in the Leaderboard, THE Leaderboard SHALL show the User's Display_Name instead of the Real_Name.
5. THE Platform SHALL use the Real_Name only in private, authenticated contexts such as the user's own Profile page and Admin views.

---

### Requirement 4: Subscription Privacy — Hide Subscription Status from Other Users

**User Story:** As a User, I want my subscription status to be private, so that other users cannot determine whether I have an active subscription or what plan I am on.

#### Acceptance Criteria

1. WHEN the Messages_Feature loads the list of all users to populate conversations, THE Messages_Feature SHALL not expose the `subscription_active`, `subscription_tier`, `subscription_end_date`, or `trial_end_date` fields of other users to the requesting User's client.
2. WHEN a User views another User's profile or conversation header in the Messages_Feature, THE Messages_Feature SHALL not display any subscription tier badge, trial status, or payment-related information for that other User.
3. THE Platform SHALL ensure that the user listing API call used by the Messages_Feature returns only the fields required for messaging: user identifier, Display_Name, and avatar initials data.
4. WHEN a User views the Leaderboard, THE Leaderboard SHALL not display subscription tier or payment status for any listed User.
5. THE Platform SHALL ensure that subscription and payment information is visible only to the authenticated User themselves (on their own Profile page) and to Admins.

---

### Requirement 5: POPI Act — Privacy Notice and Informed Consent

**User Story:** As a User, I want to be informed about what personal data is collected and why before I register, so that I can give informed consent in compliance with the POPI Act.

#### Acceptance Criteria

1. WHEN a User accesses the Registration_Flow, THE Registration_Flow SHALL display a link to the Privacy Notice before the User submits the registration form.
2. WHEN a User attempts to submit the registration form, THE Registration_Flow SHALL require the User to check a consent checkbox confirming they have read and agree to the Privacy Notice.
3. IF a User attempts to submit the registration form without checking the consent checkbox, THEN THE Registration_Flow SHALL display an error message and prevent submission.
4. WHEN a User provides consent, THE Profile_Manager SHALL record a Consent_Record containing the User's identifier, the timestamp of consent, and the version of the Privacy Notice accepted.
5. THE Platform SHALL make the Privacy Notice accessible at a dedicated, publicly reachable URL at all times.
6. THE Privacy Notice SHALL describe: the categories of personal information collected (name, email, phone number, banking details, grade level), the purpose of collection, the legal basis under POPI Act, the retention period, the User's rights (access, correction, deletion, objection), and the contact details of the Information Officer.

---

### Requirement 6: POPI Act — Data Subject Rights (Access and Deletion)

**User Story:** As a User, I want to be able to request access to my personal data and request deletion of my account, so that I can exercise my rights under the POPI Act.

#### Acceptance Criteria

1. WHEN a User visits the Profile page, THE Profile_Manager SHALL display a "Download My Data" option that allows the User to request a copy of their stored personal information.
2. WHEN a User activates the "Download My Data" option, THE Profile_Manager SHALL provide the User with a summary of their stored personal data fields (name, email, phone number, grade, subscription status, consent record) in a readable format.
3. WHEN a User visits the Profile page, THE Profile_Manager SHALL display a "Delete My Account" option.
4. WHEN a User activates the "Delete My Account" option, THE Profile_Manager SHALL present a confirmation dialog explaining that deletion is permanent and will remove all personal data.
5. WHEN a User confirms account deletion, THE Profile_Manager SHALL initiate the deletion of the User's personal data and sign the User out of the Platform.
6. IF an error occurs during account deletion, THEN THE Profile_Manager SHALL display an error message and instruct the User to contact the Information Officer by email.

---

### Requirement 7: POPI Act — Banking Details Protection

**User Story:** As a User, I want to know that my banking details are protected and used only for the stated purpose, so that I can trust the Platform with sensitive financial information.

#### Acceptance Criteria

1. WHEN banking details are displayed on the Profile page, THE Profile_Manager SHALL mask the account number, showing only the last 4 digits (e.g., `**** **** 1234`).
2. WHEN a User saves banking details, THE Profile_Manager SHALL display a clear notice stating that banking details are stored solely for the purpose of processing refunds and are not shared with third parties.
3. THE Platform SHALL not transmit raw banking account numbers to the client in API responses used by non-profile pages.
4. WHEN a User requests account deletion, THE Profile_Manager SHALL include banking details in the data to be deleted.

---

### Requirement 8: POPI Act — Retention and Minimisation

**User Story:** As a platform operator, I want to collect only the personal information necessary for the service and retain it only as long as needed, so that the Platform complies with the POPI Act's minimisation and retention principles.

#### Acceptance Criteria

1. THE Registration_Flow SHALL collect only the following personal information fields: Real_Name, email address, phone number, grade level, and optionally banking details.
2. THE Registration_Flow SHALL label banking details as optional and explain the specific purpose (refunds only) at the point of collection.
3. WHEN a User's subscription has been inactive for more than 24 months, THE Platform SHALL notify the User by email that their account and personal data will be deleted within 30 days unless they reactivate.
4. THE Privacy Notice SHALL state the data retention period for each category of personal information collected.
