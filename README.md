# AttendEase — Student Attendance Management System

AttendEase is a complete attendance management application built with the MEAN-style stack (Angular frontend + Node/Express backend + MongoDB). It provides role-based access for admins, teachers, and students to manage and view attendance records, generate reports, and maintain class/subject data.

## Why we built this

- To simplify attendance tracking and reporting for colleges and schools.
- To provide a centralised, secure system where admins manage entities, teachers mark attendance, and students view their records.
- To demonstrate a full-stack real-world application using modern Angular features and a Node.js API.

## Key Benefits / Problems Solved

- Replaces manual paper-based or spreadsheet attendance with a reliable digital workflow.
- Gives teachers an easy interface to mark daily attendance and generate reports.
- Provides students with instant access to their attendance statistics and subject-wise breakdowns.
- Helps admins centrally manage users, classes, subjects, and view organization-wide statistics.

## Tech Stack

- Frontend: Angular 17 (standalone components), RxJS, Bootstrap 5
- Backend: Node.js, Express.js
- Database: MongoDB (Mongoose models)
- Auth: JWT (HTTP-only cookies or token handling in frontend), bcrypt for password hashing
- Dev / Tooling: npm, nodemon (for dev), common JS/TS toolchain for frontend

## High-level Architecture

- Frontend (frontend/) — Angular app with core services (auth, admin, teacher, student), guards, and interceptors.
- Backend (backend/) — Express server exposing REST APIs, controllers per role, middleware for auth/role checks, and Mongoose models for persistence.

Typical flow:
- User logs in via frontend -> frontend stores token (or cookies) -> frontend calls protected APIs -> backend validates JWT and role -> backend performs DB operations.

## Features

- Role-based access control: `admin`, `teacher`, `student`.
- Admin:
    - Manage students, teachers, classes, and subjects (CRUD).
    - View attendance statistics and high-level reports.
- Teacher:
    - Mark attendance per class/subject/date.
    - View assigned subjects and students.
    - Generate subject-wise attendance reports.
- Student:
    - View personal attendance, subject-wise breakdown, monthly summaries, and overall percentage.
- Security:
    - JWT authentication and token expiry.
    - Password hashing with bcrypt.
    - Protected routes and middleware-based role guards.

## Project Structure (overview)

- backend/
    - connection/connect.js — DB connection
    - controllers/ — route handlers (admin.controller.js, auth.controller.js, student.controller.js, teacher.controller.js)
    - middleware/auth.middleware.js — JWT and role checks
    - models/ — Mongoose schemas (User, Student, Teacher, Class, Subject, Attendance, etc.)
    - routes/ — Express route definitions
    - server.js — app entrypoint
- frontend/
    - src/app/core/ — guards, interceptors, services
    - src/app/features/ — feature modules and components (admin, teacher, student, auth)
    - main.ts, index.html, styles.css

## Installation & Setup

Prerequisites:
- Node.js (v18+ recommended)
- MongoDB (local or hosted)
- npm or yarn

1) Backend

```bash
cd backend
npm install
```

Create a `.env` file (copy from any example or create) with at least:

```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/attendease
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
NODE_ENV=development
```

Start MongoDB, then run:

```bash
# development
npm run dev

# production
npm start
```

The backend server typically runs on `http://localhost:5001` (confirm `PORT` in `.env`).

2) Frontend

```bash
cd frontend
npm install
npm start
```

The Angular app typically runs on `http://localhost:4200`.

3) (Optional) Seed the database

- Use `backend/seedDatabase.js` (if present) or POST the default users via API / insert documents directly into MongoDB to create test users and sample data.

## Default/Test Users (suggested)

- Admin: admin@attendease.com / admin123
- Teacher: teacher@attendease.com / teacher123
- Student: student@attendease.com / student123

Create these either via the registration API or directly in MongoDB for quicker testing.

## API (selected endpoints)

Authentication
- `POST /api/auth/login` — user login
- `POST /api/auth/register` — register new user
- `GET /api/auth/me` — get current authenticated user

Admin (protected)
- `GET /api/admin/students`
- `POST /api/admin/students`
- `PUT /api/admin/students/:id`
- `DELETE /api/admin/students/:id`
- `GET /api/admin/teachers`
- `POST /api/admin/teachers`
- `GET /api/admin/classes`
- `POST /api/admin/classes`
- `GET /api/admin/subjects`
- `POST /api/admin/subjects`
- `GET /api/admin/attendance/stats`

Teacher (protected)
- `GET /api/teacher/subjects`
- `GET /api/teacher/students/:classId`
- `POST /api/teacher/attendance`
- `GET /api/teacher/attendance/:subjectId/:date`
- `GET /api/teacher/attendance/report/:subjectId`

Student (protected)
- `GET /api/student/attendance`
- `GET /api/student/attendance/subject/:subjectId`
- `GET /api/student/attendance/monthly/:year/:month`
- `GET /api/student/attendance/stats`

Note: Confirm exact routes and payloads in the backend `routes` and `controllers` folders.

## Development Notes

- Frontend uses guards and an `auth.interceptor` to attach tokens to requests and protect routes.
- Backend middleware verifies JWTs and checks user roles before controller invocation.
- Attendance editing may be restricted (e.g., same-day edits only) — check `teacher.controller.js` for business rules.

## Contributing

- Issues and pull requests are welcome.
- Follow the existing code style and add meaningful commit messages.
- Run and test both frontend and backend locally before opening a PR.

## License

- This repository is licensed under the ISC License. See the `LICENSE` file for details.

## Where to look in this repo

- Backend: [backend](backend)
- Frontend (Angular): [frontend](frontend)

For quick reference, see the main server entry at [backend/server.js](backend/server.js) and the frontend app root at [frontend/src/main.ts](frontend/src/main.ts).

---

If you'd like, I can also:
- Add a Quick Start section with copyable curl examples for authentication and attendance marking.
- Generate a small Postman collection for the most-used endpoints.

Updated README file: [README.md](README.md)
