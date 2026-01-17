# Backend Setup (placed here for repository convenience)

This file contains backend-specific setup and quick notes so you can run the API even when viewing the frontend folder.

## Purpose

- Run and test the Express + MongoDB backend for AttendEase.

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local, Docker, or Atlas)
- npm or yarn

## Install & Run

```bash
cd backend
npm install

# development (nodemon)
npm run dev

# production
npm start
```

By default the server uses `PORT=5001`; confirm or override in `backend/.env`.

## Required environment variables

Create `backend/.env` with at minimum:

```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/attendease
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
NODE_ENV=development
```

## Optional: seed demo data

If `backend/seedDatabase.js` is present you can populate demo users and sample records:

```bash
node backend/seedDatabase.js
```

Inspect the script before running — it will use `MONGODB_URI` from the `.env`.

## Quick test flow

- Login: `POST /api/auth/login` (returns JWT)
- Attach token: `Authorization: Bearer <token>` header for protected routes
- Admin endpoints: `/api/admin/*`, Teacher endpoints: `/api/teacher/*`, Student endpoints: `/api/student/*`

## Useful files to inspect

- App entry: [backend/server.js](backend/server.js)
- DB connection: [backend/connection/connect.js](backend/connection/connect.js)
- Auth controller: [backend/controllers/auth.controller.js](backend/controllers/auth.controller.js)

If you want example curl commands or a Postman collection for backend endpoints, I can add them next.
