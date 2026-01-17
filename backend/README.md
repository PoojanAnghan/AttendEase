# AttendEase — Backend (Express + MongoDB)

This folder contains the Express.js REST API for AttendEase. It handles authentication, role-based authorization, and CRUD operations for students, teachers, classes, subjects, and attendance records.

## Purpose

- Provide secure endpoints for the Angular frontend.
- Enforce role-based access (admin / teacher / student).
- Persist data in MongoDB using Mongoose models.

## Folder overview

- `connection/connect.js` — MongoDB connection setup
- `controllers/` — Request handlers (auth, admin, teacher, student)
- `models/` — Mongoose schemas (User, Student, Teacher, Class, Subject, Attendance, TeacherAssignment)
- `middleware/auth.middleware.js` — JWT verification and role checks
- `routes/` — route declarations grouped by role
- `server.js` — app bootstrap and global middleware
- `seedDatabase.js` — (optional) seed script for demo data

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local or hosted)
- npm or yarn

## Install dependencies

```bash
cd backend
npm install
```

## Environment

Create a `.env` file at `backend/.env` with the following minimum values:

```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/attendease
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
NODE_ENV=development
```

Adjust `PORT` and `MONGODB_URI` for your environment (Atlas, Docker, etc.).

## Useful npm scripts

- `npm start` — start the server in production mode
- `npm run dev` — start the server in development mode (usually uses `nodemon`)

Run the dev server:

```bash
cd backend
npm run dev
```

By default the API listens on `http://localhost:5001` (confirm `PORT` in `.env`).

## Optional: seed demo data

If `seedDatabase.js` exists you can run it to populate sample users and records:

```bash
node seedDatabase.js
```

Check the script contents before running; it will connect to the DB using `MONGODB_URI`.

## Quick testing tips

- Use Postman or curl to test auth endpoints (`/api/auth/login`, `/api/auth/register`).
- After login, include the returned JWT in `Authorization: Bearer <token>` header (or follow the frontend token strategy).
- Check protected admin/teacher/student routes require proper roles.

## Notes for developers

- Controllers implement business logic; modify them to change rules (e.g., edit attendance restrictions).
- Middleware (`auth.middleware.js`) centralises token verification and role enforcement.
- Models live in `models/` and should be validated and migrated carefully.

## Where to look

- App entry: [backend/server.js](backend/server.js)
- DB connection: [backend/connection/connect.js](backend/connection/connect.js)
- Auth controller: [backend/controllers/auth.controller.js](backend/controllers/auth.controller.js)

If you want, I can add example curl commands or generate a Postman collection for the backend endpoints.
