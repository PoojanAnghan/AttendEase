# AttendEase: Vercel Deployment Guide (Free Tier)

This guide will walk you through deploying the **AttendEase** (MEAN Stack) project for free using **Vercel** for the application and **MongoDB Atlas** for the database.

---

## 1. Prerequisites
- A [GitHub](https://github.com/) account.
- A [Vercel](https://vercel.com/) account.
- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account (Free Tier).

---

## 2. Database Setup (MongoDB Atlas)

Since Vercel is serverless, you need a cloud-hosted MongoDB.

1.  **Create a Cluster**: Click "Build a Database" and choose the **M0 (Free)** cluster.
2.  **Network Access**: Go to "Network Access" and click **"Add IP Address"**. Select **"Allow Access from Anywhere"** (0.0.0.0/0) so Vercel can connect.
3.  **Database User**: Go to "Database Access" and create a user (e.g., `dbAdmin`) with a strong password. **Save these credentials.**
4.  **Get Connection String**:
    - Click **"Connect"** on your cluster.
    - Choose **"Drivers"** -> **Node.js**.
    - Copy the connection string. It looks like: `mongodb+srv://dbAdmin:<password>@cluster0.abcde.mongodb.net/attendease?retryWrites=true&w=majority`
    - **Replace `<password>`** with your actual password.

---

## 3. Backend Preparation

To make your Express backend work on Vercel, you need a configuration file.

1.  **Create `backend/vercel.json`**:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server.js"
    }
  ]
}
```

2.  **Export the App**: Ensure `backend/server.js` exports the `app` at the end:
```javascript
// Add this to the very end of backend/server.js
module.exports = app;
```

---

## 4. Frontend Preparation

1.  **Update Environment**: Go to `frontend/src/environments/environment.prod.ts` and set your backend URL (Vercel will give you this after the backend is deployed).
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://attendease-api.vercel.app/api' // Replace with your backend Vercel URL
};
```

2.  **Create `frontend/vercel.json`**:
```json
{
  "version": 2,
  "routes": [
    { "handle": "filesystem" },
    { "src": "/(.*)", "dest": "/index.html" }
  ]
}
```

---

## 5. Deployment Steps

Vercel works best by connecting to a GitHub repository.

### Step A: Push to GitHub
1.  Initialize a Git repo if you haven't: `git init`
2.  Commit all files: `git add . && git commit -m "Deployment ready"`
3.  Push to a new GitHub repository.

### Step B: Deploy Backend
1.  In Vercel, click **"Add New"** -> **Project**.
2.  Import your GitHub repo.
3.  **Root Directory**: Set this to `backend`.
4.  **Framework Preset**: Select `Other`.
5.  **Environment Variables**: Add:
    - `MONGODB_URI`: Your MongoDB Atlas connection string.
    - `JWT_SECRET`: A long random string.
    - `JWT_EXPIRE`: `7d`
    - `PORT`: `5001` (Though Vercel handles this automatically).
6.  Click **Deploy**.
7.  Copy your **Deployed URL** (e.g., `https://attendease-api.vercel.app`).

### Step C: Deploy Frontend
1.  Go back to Vercel Dashboard -> **"Add New"** -> **Project**.
2.  Import the same GitHub repo.
3.  **Root Directory**: Set this to `frontend`.
4.  **Framework Preset**: Select `Angular`.
5.  **Build Command**: `npm run build`
6.  **Output Directory**: `dist/attendease-frontend` (Check your `angular.json` for exact name).
7.  Click **Deploy**.

---

## 6. Post-Deployment (Crucial)
1.  **Update Frontend URL**: If you didn't have the Backend URL earlier, update `frontend/src/environments/environment.prod.ts`, push the change, and Vercel will re-deploy automatically.
2.  **Database Seeding**: Use a tool like MongoDB Compass or run the `seedDatabase.js` script locally while pointing to the Atlas URI to populate initial data (Superadmin, etc.).

---

> [!TIP]
> **Free Tier Caveat**: Vercel Serverless functions have a 10-second timeout on the Hobby plan. Keep your bulk exports/imports reasonably sized or optimize them for speed!

