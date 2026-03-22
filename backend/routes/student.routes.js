const express = require("express");
const router = express.Router();
const {
  getMyAttendance,
  getAttendanceBySubject,
  getMonthlyAttendance,
  getAttendanceStats,
  getMyProfile,
  updateMyProfile,
  getMyLectures,
} = require("../controllers/student.controller");
const { protect, authorize, attachInstitute } = require("../middleware/auth.middleware");

// All routes require authentication and student role
router.use(protect);
router.use(authorize("student"));
router.use(attachInstitute);

router.get("/profile", getMyProfile);
router.put("/profile", updateMyProfile);
router.get("/attendance", getMyAttendance);
router.get("/attendance/subject/:subjectId", getAttendanceBySubject);
router.get("/attendance/monthly/:year/:month", getMonthlyAttendance);
router.get("/attendance/stats", getAttendanceStats);
router.get("/lectures", getMyLectures);

module.exports = router;
