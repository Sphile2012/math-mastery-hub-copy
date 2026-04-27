# Requirements Document

## Introduction

This feature formalizes and extends the admin access management system for **Prince Math Academy** — a Grade 10–12 mathematics tutoring platform. Currently, admin access is hardcoded to a single email address. This feature introduces a proper role-based admin system that allows the platform owner to grant admin privileges to a designated user ("Prince"), enabling full content and user management through a dedicated Admin Panel.

Admin capabilities include: uploading educational content (videos), deleting admin-managed resources, removing users, restoring soft-deleted content and users, and viewing/managing student subscriptions.

---

## Glossary

- **Admin_Panel**: The restricted administrative interface accessible only to users with the `admin` role.
- **Admin_User**: A user account that has been granted the `admin` role by the platform owner.
- **Content**: Educational resources managed by the Admin_User, including video lessons and associated metadata (thumbnails, descriptions, grades, topics).
- **Platform_Owner**: The original creator and operator of Prince Math Academy, identified by the primary admin email address.
- **Soft_Delete**: A deletion mechanism that marks a record as deleted without permanently removing it from the database, enabling future restoration.
- **Student**: A registered user with the `student` role who consumes educational content on the platform.
- **Subscription**: A time-bound access grant that allows a Student to view Premium-tier content.
- **System**: The Prince Math Academy web application.
- **User_Management_Module**: The section of the Admin_Panel responsible for listing, removing, and restoring Student accounts.
- **Content_Management_Module**: The section of the Admin_Panel responsible for uploading, editing, deleting, and restoring Content.
- **Subscription_Management_Module**: The section of the Admin_Panel responsible for viewing and managing Student subscriptions.

---

## Requirements

### Requirement 1: Admin Role Assignment

**User Story:** As the Platform_Owner, I want to grant admin access to a specific user by email, so that a trusted person can manage the platform on my behalf.

#### Acceptance Criteria

1. THE System SHALL support an `admin` role on user accounts distinct from the `student` role.
2. WHEN the Platform_Owner grants the `admin` role to a user account, THE System SHALL persist the role change immediately.
3. WHEN a user account is assigned the `admin` role, THE System SHALL display the Admin_Panel navigation link to that user upon their next page load.
4. IF a user without the `admin` role attempts to access any Admin_Panel route, THEN THE System SHALL deny access and display an "Access Denied" message.
5. THE System SHALL allow the Platform_Owner to revoke the `admin` role from any Admin_User, returning the account to the `student` role.

---

### Requirement 2: Content Upload

**User Story:** As an Admin_User, I want to upload video lessons with metadata, so that students can access new educational content.

#### Acceptance Criteria

1. WHEN an Admin_User submits a video upload form with a valid title and grade, THE Content_Management_Module SHALL create a new Content record and make it available to students.
2. WHEN an Admin_User uploads a video file, THE Content_Management_Module SHALL accept files up to 500 MB in size.
3. WHEN an Admin_User uploads a thumbnail image, THE Content_Management_Module SHALL accept image files up to 5 MB in size.
4. IF an Admin_User submits a video upload form without a required field (title or grade), THEN THE Content_Management_Module SHALL reject the submission and display a descriptive validation error identifying the missing field.
5. IF a video file exceeds 500 MB or a thumbnail exceeds 5 MB, THEN THE Content_Management_Module SHALL reject the file and display an error message stating the size limit.
6. WHEN a new Content record is successfully created, THE System SHALL send notifications to enrolled Students in the matching grade.
7. THE Content_Management_Module SHALL support the following metadata fields per Content record: title, description, grade (Grade 10, 11, or 12), tier (Standard or Premium), topic, duration, video URL, and thumbnail URL.

---

### Requirement 3: Content Deletion and Restoration

**User Story:** As an Admin_User, I want to delete and restore video lessons, so that I can manage the content library without permanently losing data.

#### Acceptance Criteria

1. WHEN an Admin_User confirms deletion of a Content record, THE Content_Management_Module SHALL soft-delete the record, removing it from student-facing views immediately.
2. WHEN a Content record is soft-deleted, THE Content_Management_Module SHALL retain the record in the admin view with a "Deleted" status indicator.
3. WHEN an Admin_User restores a soft-deleted Content record, THE Content_Management_Module SHALL reinstate the record to active status, making it visible to students again.
4. IF an Admin_User attempts to delete a Content record, THEN THE Content_Management_Module SHALL display a confirmation dialog before executing the deletion.
5. THE Content_Management_Module SHALL display the count of active Content records and soft-deleted Content records separately in the Admin_Panel.

---

### Requirement 4: User Removal and Restoration

**User Story:** As an Admin_User, I want to remove and restore student accounts, so that I can enforce platform policies and recover accounts when needed.

#### Acceptance Criteria

1. WHEN an Admin_User confirms removal of a Student account, THE User_Management_Module SHALL soft-delete the account, preventing the Student from logging in.
2. WHEN a Student account is soft-deleted, THE User_Management_Module SHALL retain the account record in the admin view with a "Removed" status indicator.
3. WHEN an Admin_User restores a soft-deleted Student account, THE User_Management_Module SHALL reinstate the account to active status, allowing the Student to log in again.
4. IF an Admin_User attempts to remove a Student account, THEN THE User_Management_Module SHALL display a confirmation dialog before executing the removal.
5. THE User_Management_Module SHALL display the total count of active Students and removed Students separately in the Admin_Panel.
6. THE User_Management_Module SHALL list all Student accounts with their name, email, registration date, and current subscription status.

---

### Requirement 5: Subscription Management

**User Story:** As an Admin_User, I want to view and manage student subscriptions, so that I can resolve billing issues and ensure correct access levels.

#### Acceptance Criteria

1. THE Subscription_Management_Module SHALL display a list of all Student subscriptions including: student name, email, subscription tier, subscription start date, subscription end date, and active status.
2. WHEN an Admin_User views the subscription list, THE Subscription_Management_Module SHALL indicate which subscriptions are currently active and which have expired.
3. WHEN an Admin_User manually activates a subscription for a Student, THE Subscription_Management_Module SHALL set the Student's `subscription_active` flag to `true` and record the updated subscription end date.
4. WHEN an Admin_User manually deactivates a subscription for a Student, THE Subscription_Management_Module SHALL set the Student's `subscription_active` flag to `false`.
5. THE Subscription_Management_Module SHALL allow the Admin_User to filter the subscription list by status (active, expired, trial).
6. WHEN a Student's subscription end date passes, THE System SHALL automatically set the Student's `subscription_active` flag to `false` on the next access check.

---

### Requirement 6: Admin Panel Dashboard

**User Story:** As an Admin_User, I want a summary dashboard in the Admin Panel, so that I can quickly assess the state of the platform.

#### Acceptance Criteria

1. THE Admin_Panel SHALL display the following summary statistics: total active Content records, total active Students, total views across all Content, and average views per Content record.
2. WHEN an Admin_User navigates to the Admin_Panel, THE System SHALL load and display the dashboard statistics within 3 seconds under normal network conditions.
3. THE Admin_Panel SHALL provide navigation tabs or sections for: Content Management, User Management, and Subscription Management.
4. WHILE an Admin_User is logged in, THE Admin_Panel SHALL display the Admin_User's name and an "Admin" role badge in the navigation header.
