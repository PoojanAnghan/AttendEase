const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./connection/connect");

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database Connection
connectDB();

// Routes
app.use("/api/superadmin", require("./routes/superadmin.routes"));
app.use("/api/institute-owner", require("./routes/institute-owner.routes"));
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/admin", require("./routes/admin.routes"));
app.use("/api/teacher", require("./routes/teacher.routes"));
app.use("/api/student", require("./routes/student.routes"));

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "AttendEase Server Running" });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal Server Error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

module.exports = app;
