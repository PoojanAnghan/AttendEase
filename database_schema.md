# Database Schema Documentation

This document provides a comprehensive overview of the `AttendEase` project database schema. It details the entity structures, relationships, cardinality, and data integrity constraints enforced by the Mongoose models.

## 1. System Overview
The system is built on **MongoDB** using **Mongoose** for object modeling. The platform operates on a **Multi-Tenant Architecture** (SaaS model), meaning all academic, operational, and user data is strictly scoped to an isolated `Institute` entity via a required reference field and unique compound indices. The core entities revolve around **Tenant Management** (Institute), **User Management** (Users, Students, Teachers), **Academic Management** (Departments, Courses, Classes, Subjects), and **Operational Data** (Attendance, Teacher Assignments, Promotion Logs).

## 2. Entity Definitions

### 2.1 Tenant Management

#### **Institute** (`Institute.model.js`)
*   **Responsibility**: Top-level tenant container representing an educational institution.
*   **Key Fields**:
    *   `name` (Required), `code` (Unique, Uppercase).
    *   `email`, `phone`, `address`, `logo`.
    *   `subscription` (plan: 'free'|'basic'|'premium', expiresAt).
    *   `isActive` (Boolean).

### 2.2 User Management Layer

#### **User** (`User.model.js`)
*   **Responsibility**: Central authentication entity. Stores login credentials and basic profile info common to all roles.
*   **Key Fields**:
    *   `name`, `email` (Unique, Lowercase), `password` (Hashed), `role` (Enum: 'superadmin', 'institute_owner', 'admin', 'teacher', 'student'), `phone`, `isActive`.
    *   `institute`: FK to **Institute** (Required unless role is 'superadmin').
*   **Relationships**:
    *   Has zero-or-one **Student** profile (1-to-0/1).
    *   Has zero-or-one **Teacher** profile (1-to-0/1).

#### **Student** (`Student.model.js`)
*   **Responsibility**: Extended profile for students. Linked to a User for auth.
*   **Key Fields**:
    *   `userId`: FK to **User** (Required).
    *   `rollNumber`: Unique Identifier within a class/institute context.
    *   `institute`: FK to **Institute**.
    *   `department`, `course`, `class` (FKs).
    *   `year`, `semester` (Academic Progress), `division`.
*   **Constraints**:
    *   Compound Unique Index: `{ rollNumber, class, institute }` prevents duplicate active roll numbers internally.

#### **Teacher** (`Teacher.model.js`)
*   **Responsibility**: Extended profile for teachers. Linked to a User for auth.
*   **Key Fields**:
    *   `userId`: FK to **User** (Required).
    *   `employeeId`: Unique Identifier within an institute.
    *   `institute`: FK to **Institute**.
    *   `department`: Array of FKs to **Department**.
    *   `course`: Array of FKs to **Course**.
    *   `subjects`: Array of FKs to **Subject** (Specialization/Capability).
*   **Constraints**:
    *   Compound Unique Index: `{ employeeId, institute }`.

### 2.3 Academic Structure Layer

#### **Department** (`Department.model.js`)
*   **Responsibility**: Top-level academic unit (e.g., Computer Science, Mechanical) within an institute.
*   **Key Fields**:
    *   `name`, `code` (Uppercase).
    *   `institute`: FK to **Institute**.
*   **Constraints**:
    *   Compound Unique Indexes: `{ name, institute }` and `{ code, institute }`.

#### **Course** (`Course.model.js`)
*   **Responsibility**: A degree program offered by a department (e.g., BCA, B.Tech).
*   **Key Fields**:
    *   `name`, `code`.
    *   `department`: FK to **Department**.
    *   `institute`: FK to **Institute**.
    *   `duration` (years), `semesters` (total count).
*   **Constraints**:
    *   Compound Unique Index: `{ code, institute }`.

#### **Class** (`Class.model.js`)
*   **Responsibility**: A specific group of students for a specific academic cycle (e.g., SY-BCA-A-2025).
*   **Key Fields**:
    *   `name`.
    *   `department`, `course`, `institute`: FKs.
    *   `year`, `semester`, `division`.
    *   `academicYear` (String, e.g., "2025-2026").
*   **Virtuals**:
    *   `className`: Generated string if name is missing (`Department-YearX-SemY`).
*   **Constraints**:
    *   Compound Unique Index: `{ name, department, course, year, semester, division, institute }`.

#### **Subject** (`Subject.model.js`)
*   **Responsibility**: A specific topic taught within a course (e.g., Data Structures).
*   **Key Fields**:
    *   `name`, `code`.
    *   `department`, `course`, `institute`: FKs.
    *   `semester`: (Number) The specific semester this subject belongs to.
    *   `classes`: Array of FKs to **Class** (Where this subject is taught).
*   **Constraints**:
    *   Compound Unique Index: `{ code, course, semester, institute }`.


### 2.4 Operational Layer

#### **TeacherAssignment** (`TeacherAssignment.model.js`)
*   **Responsibility**: Dual-purpose entity. Serves as both a **subject assignment** (teacher → subject → class mapping, no date) and a **lecture record** (assignment + date + timeSlot for a scheduled lecture).
*   **Key Fields**:
    *   `teacherId`: FK to **Teacher** (Required).
    *   `subjectId`: FK to **Subject** (Required).
    *   `classId`: FK to **Class** (Required).
    *   `institute`: FK to **Institute** (Required).
    *   `year`, `semester`, `academicYear`.
    *   `date` (Optional) — present only for scheduled lectures.
    *   `timeSlot` (Optional, e.g. "09:00-10:00") — present only for scheduled lectures.
    *   `isActive` (Boolean, default: true).
*   **Usage Patterns**:
    *   **Subject Assignment**: `date` and `timeSlot` are `null` — represents "this teacher can teach this subject for this class".
    *   **Lecture Record**: `date` and `timeSlot` are set — represents a specific scheduled lecture.
*   **Constraints**:
    *   Compound Unique Index: `{ teacherId, subjectId, classId, date, timeSlot }` prevents exact duplicate records.
    *   Application-level conflict checks in `selfAssignLecture`: teacher double-booking (`teacherId + date + timeSlot`) and class double-booking (`classId + date + timeSlot`).

#### **Attendance** (`Attendance.model.js`)
*   **Responsibility**: Daily attendance record.
*   **Key Fields**:
    *   `student`: FK to **Student**.
    *   `subject`: FK to **Subject**.
    *   `class`: FK to **Class**.
    *   `teacher`: FK to **Teacher** (Who marked it).
    *   `lecture`: FK to **TeacherAssignment**.
    *   `institute`: FK to **Institute**.
    *   `date`, `lectureNumber`.
    *   `status` (Enum: "present", "absent").
*   **Constraints**:
    *   Compound Unique Index: `{ student, lecture }` ensures a student is marked only once per slot.

#### **PromotionLog** (`PromotionLog.model.js`)
*   **Responsibility**: Audit trail of bulk student promotion actions.
*   **Key Fields**:
    *   `adminId`: FK to **User**.
    *   `institute`: FK to **Institute**.
    *   `sourceFilters`: Snapshot of from-state (course, department, year, semester, division).
    *   `targetConfig`: Snapshot of to-state (classId).
    *   `studentIds`: Array of FK to **Student**.
    *   `studentCount`, `status` ("SUCCESS", "FAILED"), `errorMessage`.
    *   `rollNumberChanges`: Snapshot of old to new assigned roll keys.
    *   `graduatedStudentIds`: Array tracking students who exited rotation.

#### **Counter** (`Counter.model.js`)
*   **Responsibility**: Autoincrement tracker for sequences scoped per institute (e.g. Roll Numbers).
*   **Key Fields**:
    *   `id` (String identifier), `seq` (Number).
    *   `institute`: FK to **Institute**.
*   **Constraints**:
    *   Compound Unique Index: `{ id, institute }`.

## 3. Entity Relationships Diagram (Textual)

```mermaid
classDiagram
    Institute "1" -- "*" User : owns system access
    Institute "1" -- "*" Department : contains
    
    User "1" -- "0..1" Student : has student profile
    User "1" -- "0..1" Teacher : has teacher profile
    
    Department "1" -- "*" Course : offers
    Department "1" -- "*" Class : belongs_to
    Department "1" -- "*" Student : enrolled_in
    Department "1" -- "*" Teacher : employs

    Course "1" -- "*" Class : defines_curriculum_for
    Course "1" -- "*" Subject : contains

    Class "1" -- "*" Student : contains_students
    Class "1" -- "*" Attendance : tracks
    
    Subject "1" -- "*" Attendance : subject_of
    Subject "*" -- "*" Class : taught_in
    
    Teacher "1" -- "*" TeacherAssignment : assigned
    Teacher "1" -- "*" Attendance : marks
    
    TeacherAssignment "1" -- "1" Subject : covers
    TeacherAssignment "1" -- "1" Class : assigned_to

    Student "1" -- "*" Attendance : attends
```

## 4. Cardinality and Dependencies

| Source Entity | Relationship | Target Entity | Cardinality | Dependency Note |
| :--- | :--- | :--- | :--- | :--- |
| **User/Entities** | belongs to | **Institute** | N:1 | All multi-tenant data relies entirely on the Institute existence. |
| **Student** | belongs to | **User** | 1:1 | Student cannot exist without User. |
| **Student** | belongs to | **Class** | N:1 | Student is in one active Class at a time. |
| **Class** | belongs to | **Course** | N:1 | Class is an instance of a Course year/sem. |
| **Attendance**| references | **Student** | N:1 | Deleting Student orphans Attendance (Requires Cascade Logic). |
| **Attendance**| references | **TeacherAssignment** | N:1 | Attendance tracks a specific lecture slot. |

## 5. Data Integrity Constraints

### 5.1 Unique Constraints (Multi-Tenant Scoped)
*   **Institute**: `code` (Global Unique)
*   **User**: `email` (Global Unique)
*   **Student**: `{ rollNumber, class, institute }`
*   **Teacher**: `{ employeeId, institute }`
*   **Course**: `{ code, institute }`
*   **Department**: `{ name, institute }`, `{ code, institute }`
*   **Subject**: `{ code, course, semester, institute }`
*   **Attendance**: `{ student, lecture }`
*   **TeacherAssignment**: `{ teacherId, subjectId, classId, date, timeSlot }`
*   **Counter**: `{ id, institute }`

### 5.2 Referential Integrity (Foreign Keys)
*   Most relationships are soft-forced by Mongoose `ObjectId` types with `ref`.
*   **Application Level**: The backend controllers typically verify existence (e.g., `Class.findById`) before creating dependent records (e.g., `Student`).
*   **Cascading Deletes**: Implemented via Superadmin controllers (`deleteInstitute(id)` uses `Promise.all` over 11 collections) and Admin controllers (Student cascading).

## 6. Dependency Mapping for Promotion
When promoting students (Bulk Carry-Forward):
1.  **Student** depends on target **Class**.
2.  **Class** must depend on valid **Course**, **Department**, and **Institute**.
3.  **Roll Number** depends on **Course**, **Year**, **Semester**, **Division** sequentially allocated via **Counter** locking.

*Logic*: To promote a student, the Target Class must exist. If it doesn't, it must be created first, linking to the correct Department/Course. Then the student is moved, and their Roll Number is securely generated via a concurrent counter increment based on the new class context, logging out an audit trail to `PromotionLog`.
