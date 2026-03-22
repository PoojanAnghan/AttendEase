# AttendEase Setup Guide

This guide will help you set up and run the **AttendEase** project from scratch, even if you haven't installed anything yet.

## 1. Prerequisites (Install these first)

Since you have a fresh environment, you need to install the following tools:

### Step 1: Install Node.js
- Download and install **Node.js (LTS version)** from: [https://nodejs.org/](https://nodejs.org/)
- Check installation in your terminal:
  ```powershell
  node -v
  npm -v
  ```

### Step 2: Install MongoDB
This project requires a MongoDB database. You have two options:
- **Option A (Recommended for Local):** Download and install **MongoDB Community Server** from [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community).
  - During installation, make sure to select "Install MongoDB as a Service".
  - Install **MongoDB Compass** (optional but helpful GUI).
- **Option B (Cloud):** Use [MongoDB Atlas](https://www.mongodb.com/atlas/database) for a free cloud database.

### Step 3: Install Angular CLI
Open your terminal (Command Prompt or PowerShell) and run:
```powershell
npm install -g @angular/cli
```
Verify installation:
```powershell
ng version
```

---

## 2. Backend Setup

1. Open your terminal and navigate to the `backend` folder:
   ```powershell
   cd d:\Projects\AttendEase\backend
   ```

2. Install dependencies:
   ```powershell
   npm install
   ```
   *Note: If `seedDatabase.js` is missing, ignore any errors related to `npm run seed`.*

3. **Seed the Database (Optional but Recommended)**:
   This will populate the database with initial data (like Admin user).
   ```powershell
   npm run seed
   ```

3. **Configure Environment Variables**:
   Create a new file named `.env` in the `backend` folder (`d:\Projects\AttendEase\backend\.env`) and paste the following content:
   
   ```env
   PORT=5001
   MONGODB_URI=mongodb://localhost:27017/attendease
   JWT_SECRET=mysecretkey123
   JWT_EXPIRE=30d
   ```
   *Note: If you are using MongoDB Atlas, replace `mongodb://localhost:27017/attendease` with your Atlas connection string.*

4. Start the Backend Server:
   ```powershell
   npm run dev
   ```
   You should see: `🚀 Server running on port 5001` and `✅ MongoDB Connected Successfully`.

   **Keep this terminal open.**

---

## 3. Frontend Setup

1. Open a **new** terminal window and navigate to the `frontend` folder:
   ```powershell
   cd d:\Projects\AttendEase\frontend
   ```

2. Install dependencies:
   ```powershell
   npm install
   ```

3. Start the Frontend Application:
   ```powershell
   ng serve -o
   ```
   This command starts the Angular development server and automatically opens your default browser to `http://localhost:4200`.

---

## 4. Accessing the Application

- **Frontend (UI):** [http://localhost:4200](http://localhost:4200)
- **Backend (API):** [http://localhost:5001](http://localhost:5001)

Your AttendEase project is now running!

## 5. Default Login Credentials (from `npm run seed`)

Use these credentials to log in and view the seeded data:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@gmail.com` | `Password@admin` |
| **Teacher** (BCA) | `bca.teacher@gmail.com` | `Password@teacher` |
| **Teacher** (BBA) | `bba.teacher@gmail.com` | `Password@teacher` |
| **Student** (BCA) | `bcastudent1a@gmail.com` | `Password@bcastudent1` |
