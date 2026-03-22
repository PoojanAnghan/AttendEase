# AttendEase — Complete System Test Flow

> **Objective**: Walk through every major and minor operation in the system, from creating a new institute (Super Admin) → setting up the institute (Institute Owner & Admin) → teaching and attendance (Teacher) → viewing records (Student).

---

## Prerequisites

- Backend running: `cd backend && npm run dev`
- Frontend running: `cd frontend && ng serve -o`
- Migration done: `node migrateToMultiTenant.js`
- App URL: `http://localhost:4200`

---

## Phase 1: Super Admin — Platform Setup

> **Login**: Go to `/login/admin` → Email: `superadmin@attendease.com` / Password: `superadmin123`

### 1.1 Dashboard Stats
- [ ] Verify total institutes, users, students, teachers counts are displayed
- [ ] Verify counts match the seeded data

### 1.2 Create a New Institute
- [ ] Click **"+ New Institute"**
- [ ] Fill in: Name: `Blue Ridge College`, Code: `BRC`, Address: `789 Hill Road, Mumbai`, Email: `contact@blueridge.edu`, Phone: `022-11112222`
- [ ] Click **Create** → verify institute appears in the table
- [ ] Verify dashboard stats update (total institutes incremented)

### 1.3 Create Institute Owner
- [ ] Find **Blue Ridge College** in the table
- [ ] Click **"Add Owner"**
- [ ] Fill in: Name: `Deepak Jain`, Email: `deepak@blueridge.edu`, Password: `owner123`, Phone: `9876543210`
- [ ] Click **Create Owner** → verify no error
- [ ] Note down: `deepak@blueridge.edu` / `owner123`

### 1.4 View Institute Details (API)
- [ ] (Optional) Use Postman/curl: `GET /api/superadmin/institutes/:id` → verify institute fields, user/student/teacher counts

### 1.5 View Institute Owners (API)
- [ ] `GET /api/superadmin/institutes/:id/owners` → confirm `deepak@blueridge.edu` listed

### 1.6 Update Institute (API)
- [ ] `PUT /api/superadmin/institutes/:id` with `{ "phone": "022-99998888" }` → verify updated

### 1.7 Deactivate an Institute (Optional — test last)
- [ ] Click **Deactivate** on any test institute
- [ ] Confirm all its users are deactivated (cannot login anymore)

### 1.8 Logout
- [ ] Click **Logout** → redirected to login selection page

---

## Phase 2: Institute Owner — Institute Configuration

> **Login**: `/login/admin` → Email: `deepak@blueridge.edu` / Password: `owner123`

### 2.1 Dashboard Stats
- [ ] Verify Admins: 0, Teachers: 0, Students: 0, Departments: 0, Courses: 0, Classes: 0
- [ ] Verify institute name and details displayed in the header card

### 2.2 View Institute Details
- [ ] Verify institute name (Blue Ridge College), code (BRC), address, email, phone are shown

### 2.3 Update Institute Details (API)
- [ ] `PUT /api/institute-owner/institute` with `{ "address": "Updated Hill Road, Mumbai" }` → verify

### 2.4 Create an Admin
- [ ] Click **"+ Add Admin"**
- [ ] Fill in: Name: `Rohit Kulkarni`, Email: `rohit@blueridge.edu`, Password: `admin123`, Phone: `9123456789`
- [ ] Click **Create Admin** → verify admin appears in the table
- [ ] Note down: `rohit@blueridge.edu` / `admin123`

### 2.5 View All Admins
- [ ] Verify admin table shows `Rohit Kulkarni` with Active status

### 2.6 Deactivate Admin (test later)
- [ ] Click **Deactivate** on the admin
- [ ] Verify status changes to "Inactive"
- [ ] Try logging in as that admin → should fail with "Account is inactive"
- [ ] (Re-activate via API or create a new admin to continue testing)

### 2.7 Logout

---

## Phase 3: Institute Admin — Full Academic Setup

> **Login**: `/login/admin` → Email: `rohit@blueridge.edu` / Password: `admin123`

### 3.1 Dashboard Home
- [ ] Verify dashboard loads with stats (all zeros for new institute)
- [ ] Verify sidebar navigation links work: Dashboard, Departments, Courses, Classes, Subjects, Students, Teachers, Attendance, Lectures, Promotions

---

### 3.2 Department Management
Navigate to **Departments** from sidebar.

#### Create Departments
- [ ] Click **Add Department**
- [ ] Create: Name: `Computer Engineering`, Code: `CE`, Description: `Dept of Computer Engineering`
- [ ] Create: Name: `Mechanical Engineering`, Code: `ME`, Description: `Dept of Mechanical Engineering`
- [ ] Verify both appear in the department list

#### View Department
- [ ] Click on a department name → verify details shown

#### Edit Department
- [ ] Click Edit on `Mechanical Engineering` → change description to `Dept of Mechanical and Automotive Engineering`
- [ ] Save → verify updated

#### Delete Department
- [ ] Create a dummy department: Name: `Test Dept`, Code: `TD`
- [ ] Delete it → verify removed from list
- [ ] Verify `Computer Engineering` and `Mechanical Engineering` still present

#### Filter Active/Inactive (if applicable)
- [ ] Check if `activeOnly` filtering works on the department list

---

### 3.3 Course Management
Navigate to **Courses** from sidebar.

#### Create Courses
- [ ] Click **Add Course**
- [ ] Create: Name: `B.Tech Computer Engineering`, Code: `BTCE`, Department: `Computer Engineering`, Duration: 4, Semesters: 8, Description: `4-year CS program`
- [ ] Create: Name: `B.Tech Mechanical`, Code: `BTME`, Department: `Mechanical Engineering`, Duration: 4, Semesters: 8
- [ ] Verify both appear in course list

#### View Course
- [ ] Click on a course name → verify department is populated (shows name, not ID)

#### Edit Course
- [ ] Edit `B.Tech Mechanical` → change description → Save → verify

#### Filter Courses by Department
- [ ] If department filter exists, select `Computer Engineering` → only `BTCE` shows
- [ ] Clear filter → both courses show

#### Delete Course
- [ ] Create a dummy course, delete it → verify removed

---

### 3.4 Class Management
Navigate to **Classes** from sidebar.

#### Create Classes
- [ ] Click **Add Class**
- [ ] Create: Course: `BTCE`, Department: `Computer Engineering`, Year: 1, Semester: 1, Division: A, Academic Year: 2025-2026
- [ ] Create: Course: `BTCE`, Department: `Computer Engineering`, Year: 1, Semester: 1, Division: B, Academic Year: 2025-2026
- [ ] Create: Course: `BTME`, Department: `Mechanical Engineering`, Year: 1, Semester: 1, Division: A, Academic Year: 2025-2026
- [ ] Verify all three appear with auto-generated class names

#### View by Active/Inactive
- [ ] Toggle "Include Inactive" → verify filter works

#### Update Class Status (Activate/Deactivate)
- [ ] Deactivate `BTCE` Division B → verify status changes
- [ ] Reactivate it → verify back to active

#### Edit Class
- [ ] Edit a class's academic year → Save → verify

#### Delete Class
- [ ] Create a dummy class, delete it → verify removed

---

### 3.5 Subject Management
Navigate to **Subjects** from sidebar.

#### Create Subjects
- [ ] Click **Add Subject**
- [ ] Create: Name: `Data Structures`, Code: `CE201`, Department: `Computer Engineering`, Course: `BTCE`, Credits: 4, Classes: [BTCE Div A]
- [ ] Create: Name: `Engineering Mechanics`, Code: `ME101`, Department: `Mechanical Engineering`, Course: `BTME`, Credits: 3, Classes: [BTME Div A]
- [ ] Verify both appear in the list with correct populates

#### Duplicate Check
- [ ] Try creating another `Data Structures` for the same course → should get error "Subject already exists"

#### Edit Subject
- [ ] Edit `Data Structures` → change credits to 5 → Save → verify

#### Delete Subject
- [ ] Create a dummy subject, delete it → verify removed

---

### 3.6 Teacher Management
Navigate to **Teachers** from sidebar.

#### Create Teachers
- [ ] Click **Add Teacher**
- [ ] Create: Name: `Prof. Amit Desai`, Email: `amit@blueridge.edu`, Password: `teacher123`, Employee ID: `BRC-T001`, Department: `Computer Engineering`, Course: `BTCE`, Qualification: `M.Tech`, Specialization: `Data Science`
- [ ] Create: Name: `Dr. Sneha Patil`, Email: `sneha@blueridge.edu`, Password: `teacher123`, Employee ID: `BRC-T002`, Department: `Mechanical Engineering`, Course: `BTME`, Qualification: `Ph.D.`, Specialization: `Thermodynamics`
- [ ] Verify both appear with populated department/course names

#### Edit Teacher
- [ ] Edit `Prof. Amit Desai` → update qualification to `Ph.D. in CS` → Save → verify
- [ ] Verify the teacher's user name/phone can also be edited

#### Delete Teacher
- [ ] Create a dummy teacher, delete it → verify removed
- [ ] Verify the associated user account is also removed

---

### 3.7 Student Management
Navigate to **Students** from sidebar.

#### Auto Roll Number Generation
- [ ] Click **Add Student**
- [ ] Select Course: `BTCE`, Year: 1, Semester: 1, Division: A
- [ ] Observe the **auto-generated roll number** (e.g., `BTCE_1_1_A_001`)
- [ ] Verify the department auto-populates from the selected course

#### Create Students
- [ ] Create: Name: `Aisha Khan`, Email: `aisha@blueridge.edu`, Password: `student123`, Class: BTCE Div A, Course: BTCE, Dept: CE, Year: 1, Sem: 1, Div: A, DOB: 2005-06-15
- [ ] Create: Name: `Siddharth More`, Email: `siddharth@blueridge.edu`, Password: `student123`, Class: BTCE Div A, Course: BTCE, Dept: CE, Year: 1, Sem: 1, Div: A
- [ ] Create: Name: `Pooja Raut`, Email: `pooja@blueridge.edu`, Password: `student123`, Class: BTME Div A, Course: BTME, Dept: ME, Year: 1, Sem: 1, Div: A
- [ ] Verify all appear in the student list with correct roll numbers

#### Search Students
- [ ] Type a name (e.g., `Aisha`) in the search box → verify filtered
- [ ] Search by roll number → verify filtered

#### Filter Students
- [ ] Filter by Course → only matching students show
- [ ] Filter by Department → only matching students show
- [ ] Filter by Year/Semester/Division → verify correct filtering
- [ ] Clear all filters → all students show

#### Edit Student
- [ ] Edit `Aisha Khan` → add phone, parent contact, address → Save → verify

#### Delete Student
- [ ] Create a dummy student, delete it → verify both student profile and user account removed

---

### 3.8 Teacher Assignment (Admin-side Lecture Scheduling)
Navigate to **Lectures / Teacher Assignments** from sidebar.

#### Create Assignment
- [ ] Click **Add Assignment / Schedule Lecture**
- [ ] Select Teacher: `Prof. Amit Desai`, Subject: `Data Structures`, Class: `BTCE Div A`, Date: today, Time Slot: `10:00-11:00`
- [ ] Click Create → verify assignment appears in the list

#### Duplicate/Conflict Check
- [ ] Try scheduling the **same teacher** at the **same time slot and date** → should get conflict error
- [ ] Try scheduling the **same class** at the **same time slot and date** → should get conflict error

#### Filter Assignments
- [ ] Filter by teacher → only their assignments show
- [ ] Filter by date → verify

#### View All Assignments
- [ ] Verify populated data: teacher name, subject name/code, class name, date, time slot

#### Delete Assignment
- [ ] Delete an assignment → verify removed

---

### 3.9 Attendance Stats (Admin Dashboard)
- [ ] Navigate back to dashboard
- [ ] Verify **Attendance Statistics** section shows: Total, Present, Absent, Late counts
- [ ] (All zeros for new institute since no attendance marked yet)

### 3.10 Admin Profile
Navigate to **Profile** from sidebar or top-right.

- [ ] Verify name, email, role displayed
- [ ] Edit name → Save → verify updated in the header
- [ ] Change password: enter current password + new password → Save → verify
- [ ] Logout and login with new password → verify works
- [ ] Change password back to original

### 3.11 Admin Logout

---

## Phase 4: Teacher — Lecture Management & Attendance

> **Login**: `/login/faculty` → Email: `amit@blueridge.edu` / Password: `teacher123`

### 4.1 Teacher Dashboard Home
- [ ] Verify dashboard loads with teacher's name
- [ ] Verify sidebar navigation: Dashboard, My Subjects, Schedule Lecture, Attendance, Filled Attendance, Profile

### 4.2 View My Subjects
Navigate to **My Subjects**.
- [ ] Verify `Data Structures` appears (if admin already assigned this teacher)
- [ ] Verify associated classes shown

### 4.3 Self-Assign a Lecture
Navigate to **Schedule Lecture / Lecture Scheduling**.

#### Create Lecture
- [ ] Select Class (filtered by teacher's department/course)
- [ ] Select Subject (filtered by selected class's course)
- [ ] Select Date: today or tomorrow
- [ ] Select Time Slot: `14:00-15:00`
- [ ] Click **Schedule** → verify created

#### Conflict Handling
- [ ] Try same class + same date + same time slot → should get error
- [ ] Try teacher + same date + same time slot with different class → should get error

### 4.4 View My Lectures
Navigate to **My Lectures / Attendance Lectures**.

- [ ] Verify all scheduled lectures listed (admin-assigned + self-assigned)
- [ ] Verify each lecture shows: Subject, Class, Date, Time Slot
- [ ] Verify **status** shown: `upcoming` (future), `pending` (past, no attendance), `completed`

### 4.5 Delete My Lecture
- [ ] Self-assign a dummy lecture
- [ ] Delete it from My Lectures → verify removed

### 4.6 Mark Attendance via Lecture
Navigate to a **past or today lecture** → click **Mark Attendance** or **Edit Attendance**.

#### View Students for Lecture
- [ ] Verify all students of the lecture's class are listed
- [ ] Verify roll numbers sorted correctly
- [ ] Verify student names displayed (from userId populate)

#### Mark Each Student
- [ ] Mark `Aisha Khan` as **Present**
- [ ] Mark `Siddharth More` as **Absent**
- [ ] Add a remark for Siddharth: `Informed leave`
- [ ] Click **Submit Attendance** → verify success message

#### Verify Already-Marked State
- [ ] Go back to the same lecture → verify previously marked statuses are pre-filled
- [ ] Lecture status should now show `completed`

#### Update Attendance (Edit)
- [ ] Change Siddharth from Absent to **Late**
- [ ] Re-submit → verify updated

### 4.7 Filled Attendance
Navigate to **Filled Attendance**.

- [ ] Verify attendance records visible with: Student name, Subject, Class, Date, Status
- [ ] Filter by Subject → verify filtered
- [ ] Filter by Class → verify filtered
- [ ] Filter by Date → verify filtered
- [ ] Click **Edit Attendance** on a record → redirects to lecture attendance page

### 4.8 Delete Attendance
- [ ] Select a specific lecture's attendance → Delete → verify records removed
- [ ] Lecture status should revert to `pending`

### 4.9 Attendance Report
Navigate to **Attendance Reports**.

- [ ] Select a subject
- [ ] Set date range (start and end)
- [ ] View report → verify per-student stats: Total, Present, Absent, Late, Percentage
- [ ] Verify report accuracy against manually tracked data

### 4.10 View My Classes
- [ ] Verify classes listed match teacher's department/course assignments

### 4.11 View Subjects by Class
- [ ] Select a class → verify only subjects belonging to that class's course are shown

### 4.12 Teacher Profile
Navigate to **Profile**.

- [ ] Verify teacher details: Name, Email, Employee ID, Department, Qualification, Specialization
- [ ] Edit name, phone, department, qualification → Save → verify updated
- [ ] Verify updated name reflects in the sidebar/header

### 4.13 Teacher Logout

---

## Phase 5: Student — Viewing Records

> **Login**: `/login/student` → Email: `aisha@blueridge.edu` / Password: `student123`

### 5.1 Student Dashboard Home
- [ ] Verify dashboard loads with student's name
- [ ] Verify sidebar navigation: Dashboard, My Lectures, View Attendance, Profile

### 5.2 View My Lectures
Navigate to **My Lectures**.

- [ ] Verify lectures for the student's class are listed
- [ ] Verify each lecture shows: Subject, Teacher name, Date, Time Slot
- [ ] Verify status: `present` / `absent` / `late` / `not_marked` / `upcoming`

### 5.3 View Attendance — Overall
Navigate to **View Attendance / Attendance**.

- [ ] Verify all attendance records shown (across all subjects)
- [ ] Verify sorted by date (most recent first)
- [ ] Verify each record shows: Subject, Date, Status

### 5.4 View Attendance — By Subject
- [ ] Select a specific subject (e.g., `Data Structures`)
- [ ] Verify only that subject's attendance records shown
- [ ] Verify statistics: Total, Present, Absent, Late, Percentage

### 5.5 View Attendance — Monthly Summary
- [ ] Select a month/year
- [ ] Verify monthly attendance breakdown
- [ ] Verify statistics summary for the selected month

### 5.6 View Attendance — Overall Stats
- [ ] Verify overall stats displayed: Total, Present, Absent, Late, Excused, Percentage
- [ ] Verify per-subject breakdown shown

### 5.7 Student Profile
Navigate to **Profile**.

- [ ] Verify student details: Name, Email, Roll Number, Class, Department, Course, Year, Semester, Division
- [ ] Edit: Name, Phone, Parent Phone → Save → verify
- [ ] Verify name update reflects in the header

### 5.8 Student Logout

---

## Phase 6: Student Promotion (Admin)

> **Login**: `/login/admin` → back as `rohit@blueridge.edu` / `admin123`

### 6.1 Get Eligible Students
Navigate to **Promotions**.

- [ ] Select filters: Course: `BTCE`, Year: 1, Semester: 1, Division: A
- [ ] Click **Get Eligible Students**
- [ ] Verify `Aisha Khan` and `Siddharth More` appear

### 6.2 Preview Promotion
- [ ] Select both students
- [ ] Set target: Year: 1, Semester: 2, Division: A
- [ ] Click **Preview** → verify:
  - Old roll numbers shown
  - New roll numbers shown (e.g., `BTCE_1_2_A_001`)
  - Old Year/Sem → New Year/Sem
  - Graduation status (should be `No` for sem 2 of 8-sem course)

### 6.3 Execute Promotion
- [ ] Confirm and execute → verify success message
- [ ] Verify student list now shows updated Year: 1, Semester: 2
- [ ] Verify new roll numbers assigned
- [ ] Verify old class deactivated (if all students moved out)
- [ ] Verify new class auto-created (if it didn't exist)

### 6.4 Promotion History
Navigate to **Promotion History**.

- [ ] Verify the promotion just executed appears in the log
- [ ] Verify: Timestamp, Admin name, Source filters, Target config, Student count, Status: SUCCESS
- [ ] Click **View Details** → verify:
  - Roll number changes listed per student
  - Student names displayed
  - Source → Target details

### 6.5 Graduation Test
- [ ] Promote students to the **final semester** (semester > course.semesters)
- [ ] Verify students are marked as **inactive** (graduated)
- [ ] Verify graduated students no longer appear in active student list

---

## Phase 7: Tenant Isolation Verification

### 7.1 Cross-Institute Data Isolation
- [ ] Login as `rohit@blueridge.edu` (Blue Ridge admin)
- [ ] Verify only Blue Ridge's departments, courses, classes, subjects, students, teachers visible
- [ ] **No data** from Default Institute, Greenfield University, or Sunrise Institute should appear

### 7.2 Compare with Another Institute
- [ ] Logout → Login as `anita@greenfield.edu` (Greenfield admin)
- [ ] Verify only Greenfield's data visible
- [ ] Confirm Blue Ridge's data is **not** visible

### 7.3 Super Admin Cross-Institute View
- [ ] Login as `superadmin@attendease.com`
- [ ] Verify all 4 institutes listed (Default, Greenfield, Sunrise, Blue Ridge)
- [ ] Verify aggregate stats across all institutes

---

## Phase 8: Auth & Edge Cases

### 8.1 Login Validation
- [ ] Wrong email → "Invalid credentials"
- [ ] Wrong password → "Invalid credentials"
- [ ] Empty fields → "Please provide email and password"
- [ ] Deactivated user → "Account is inactive"

### 8.2 Role-Based Access
- [ ] Login as student → try navigating to `/admin/dashboard` → should redirect to student dashboard
- [ ] Login as teacher → try navigating to `/superadmin/dashboard` → should redirect to teacher dashboard
- [ ] Not logged in → try navigating to any protected route → should redirect to login page

### 8.3 Password Change
- [ ] Login → Profile → Change password (current + new) → verify
- [ ] Logout → Login with new password → works
- [ ] Try changing password without current password → should fail

### 8.4 Profile Update (All Roles)
- [ ] Super Admin: update name via `/api/auth/update-profile`
- [ ] Institute Owner: update name, phone
- [ ] Admin: update name, phone
- [ ] Teacher: update name, phone, department, qualification
- [ ] Student: update name, phone, parent phone

---

## Phase 9: Negative / Boundary Tests

### 9.1 Duplicate Checks
- [ ] Create department with duplicate name → error
- [ ] Create course with duplicate code → error
- [ ] Create student with duplicate email → error
- [ ] Create teacher with duplicate email → error
- [ ] Create institute with duplicate code → error

### 9.2 Invalid IDs
- [ ] `GET /api/admin/courses/invalidid` → "Invalid Course ID"
- [ ] `GET /api/admin/students/000000000000000000000000` → "Student not found"
- [ ] `DELETE /api/admin/teachers/invalidid` → appropriate error

### 9.3 Empty / Missing Required Fields
- [ ] Create student without name → error
- [ ] Create course without code → error
- [ ] Create class without year → error
- [ ] Assign teacher without date → error

### 9.4 Cross-Tenant Attack (API Level)
- [ ] Get the `_id` of a student from Institute A
- [ ] Login as admin of Institute B
- [ ] Try `GET /api/admin/students/:id` with Institute A's student ID → should return "Not found"
- [ ] Try `DELETE /api/admin/students/:id` → should fail

---

## Quick Reference — Login Credentials

| Role | Email | Password | Institute |
|------|-------|----------|-----------|
| Super Admin | `superadmin@attendease.com` | `superadmin123` | — (global) |
| GFU Owner | `ravi@greenfield.edu` | `owner123` | Greenfield University |
| GFU Admin | `anita@greenfield.edu` | `admin123` | Greenfield University |
| SIT Owner | `lakshmi@sunrise.edu` | `owner123` | Sunrise Institute |
| SIT Admin | `vikram@sunrise.edu` | `admin123` | Sunrise Institute |
| BRC Owner | `deepak@blueridge.edu` | `owner123` | Blue Ridge College |
| BRC Admin | `rohit@blueridge.edu` | `admin123` | Blue Ridge College |
| Teacher | `amit@blueridge.edu` | `teacher123` | Blue Ridge College |
| Student | `aisha@blueridge.edu` | `student123` | Blue Ridge College |
