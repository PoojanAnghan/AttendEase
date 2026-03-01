# Student Promotion (Carry-Forward) System Blueprint

## 1. System and Database Impact Analysis

### 1.1 Database Schema Impact
*   **Student Model (`Student.model.js`)**:
    *   **Impact**: High. Records will be updated in bulk.
    *   **Fields Affected**:
        *   `class`: Updated to the new Class reference (or null if unassigned/graduated).
        *   `year`: Incremented (e.g., 1 -> 2) if crossing academic year boundary.
        *   `semester`: Incremented (e.g., 1 -> 2, or 2 -> 3).
        *   `isActive`: Set to `false` for graduated students.
        *   `lastSemesterUpdate`: Updated to current timestamp.
        *   `division`: Might change or stay same (needs to be selectable).
        *   `rollNumber`: **CRITICAL UPDATE**. Must be regenerated because the format is `Course_YEAR_SEM_DIV_XXX`. Changing Year/Sem invalidates the old roll number.
*   **Class Model (`Class.model.js`)**:
    *   **Impact**: High. New Class documents are required for the new academic year to maintain history.
    *   **Strategy**: Create new `Class` documents (e.g., "SY-CS-A-2024") instead of recycling old ones. This ensures `Attendance` records linked to old classes remain historically accurate.
*   **Attendance Model (`Attendance.model.js`)**:
    *   **Impact**: Low (Indirect).
    *   **Constraint**: Attendance records link to `Class`. By not changing the properties of existing `Class` documents but conducting promotion by moving students to *new* `Class` documents, historical attendance data remains intact and queryable by the old Class ID.
*   **Course Model (`Course.model.js`)**:
    *   **Impact**: Read-only. Used to determine `duration` and total `semesters` for promotion logic (Graduation check).

### 1.2 System Dependencies
*   **Frontend**: New "Bulk Promotion" UI in Admin Dashboard.
*   **Backend**: New API endpoints in `admin.controller.js` or a dedicated `promotion.controller.js`.
*   **Validation**: Check for roll number conflicts in target class (though usually they persist or are regenerated?).

## 2. Functional & Non-Functional Requirements

### 2.1 Functional Requirements
1.  **Academic Year Transition**: Ability to define "Current" and "Next" Academic Year.
2.  **Bulk Selection**: Select students by Current Class/Year/Semester.
3.  **Target Selection**: Choose Target Class/Year/Semester (or "Graduated").
4.  **Exclusion**: Ability to manually uncheck specific students (FAIL/Detained) from the promotion list.
5.  **Graduation**: Automatically identify final-semester students and mark them as Alumni/Archived.
6.  **Rollback**: Ability to undo a promotion batch if errors occur immediately.

### 2.2 Non-Functional Requirements
1.  **Performance**: Handle promotion of hundreds of students within seconds.
2.  **Data Integrity**: ACID transactions (MongoDB Transactions) to ensure all students are promoted or none.
3.  **Audit**: Log who performed the promotion and when.

### 2.3 Validation Requirements (Conflict Prevention)
*   **Batch Homogeneity Rule**: All students selected for a single promotion batch **MUST** belong to the same:
    *   **Course** (e.g., all BCA)
    *   **Department** (e.g., all Computer Science)
    *   **Current Year** (e.g., all Year 1)
    *   **Current Semester** (e.g., all Semester 1)
    *   **Current Division** (e.g., all Div A)
*   **Why?**: Promoting a mixed batch (e.g., Year 1 and Year 2 mixed) to a single target (e.g., Year 2) would result in invalid states for half the students.
*   **System Action**: If a mixed batch is detected, the API **MUST** reject the entire request with a detailed error: *"Cannot promote mixed batch. Selected students belong to different [Attributes]. Please filter explicitly."*

## 3. Constraints and Assumptions
*   **Constraint**: MongoDB Transactions require a Replica Set (even a single-node replica set on local). If not available, manual rollback logic is needed.
*   **Assumption**: Roll numbers usually persist across semesters but might change format if they include Year/Sem.
    *   *System Check*: `getNextRollNumber` uses regex `Course_YEAR_SEM_`. Logic confirms that **Roll Numbers MUST be regenerated** during promotion to match the new Year/Semester context.
    *   *Impact*: Students will receive new Roll Numbers. Passwords (if based on Roll No) are NOT automatically updated, preserving login access.
*   **Assumption**: "Classes" are semester-specific. (e.g., A student is in "Class 1A" for Sem 1, moving to "Class 1A (Sem 2)" or "Class 2A" for Sem 3).

## 4. Promotion Logic and Workflows

### 4.0 Analysis of Current Logic (`autoProgressSemesters`)
*   **Existing Function**: `autoProgressSemesters` in `admin.controller.js`.
*   **Status**: **Incomplete & Dangerous**.
*   **Issues**:
    *   Increments `semester`/`year` integers but **fails to update the `class` reference**.
    *   **Does NOT regenerate roll numbers**, causing format mismatch (Student in Year 2 has Year 1 roll number).
    *   Blindly updates based on time (6 months) rather than academic cycle.
*   **Recommendation**: Completely replace with the workflow below.

### 4.1 Workflow: Standard Promotion (New)
1.  **Admin Input**: Select Source (Course: CS, Year: 1, Sem: 1).
2.  **System Query**: Fetch all active students fitting criteria.
3.  **Admin Review**: List students. Admin unchecks "Failures".
4.  **Target Configuration**:
    *   Target Year: 1 -> 1 (if staying in year) or 1 -> 2.
    *   Target Semester: 1 -> 2.
    *   Target Class: Select existing Class or "Create New Class".
5.  **Execution**:
    *   Verify Target Class exists.
    *   **Transaction Start**:
        *   Update `semester`, `year`, `class`.
        *   **Regenerate Roll Number**: Calculate new roll number sequence for the target class (`TargetCourse_TargetYear_TargetSem_TargetDiv_XXX`). Ensure uniqueness.
    *   **Transaction End**.

### 4.2 Workflow: Graduation
1.  **Admin Input**: Select Final Semester Students.
2.  **Execution**:
    *   Set `isActive: false`.
    *   Set `class: null` (or move to an "Alumni" pseudo-class).
    *   Tag as "Graduated".

## 5. Error Handling and Rollback
*   **Validation Errors**: (e.g., Target class full, Duplicate Roll No).
    *   *Strategy*: Dry-run validation before writing.
*   **System Failure**:
    *   *Strategy*: Use `mongoose.startSession()` and `withTransaction`. If any update fails, abort transaction.

## 6. Archival Strategy
*   **Data Retention**: Keep all historical properties in `Student` (maybe add `history` array field? No, keeping it simple: just update current fields).
*   **Access**: Archived students (`isActive: false`) excluded from default lists but accessible via "Alumni" filter.
*   **Academic Year**: Tag `Class` objects with `academicYear`. Filter Classes by Year in UI.

## 7. Audit and Logging
*   Create a simple `PromotionLog` model:
    *   `timestamp`
    *   `adminId`
    *   `sourceClass`
    *   `targetClass`
    *   `studentCount`
    *   `status` (SUCCESS/FAILED)
