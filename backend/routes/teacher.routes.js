const express = require("express");
const router = express.Router();
const {
  getMySubjects,
  getStudentsByClass,
  markAttendance,
  getAttendanceByDate,
  getAttendanceReport,
  getMyProfile,
  updateMyProfile,
  getMyFilledAttendance,
  deleteAttendance,
} = require("../controllers/teacher.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

// All routes require authentication and teacher role
router.use(protect);
router.use(authorize("teacher"));

router.get("/profile", getMyProfile);
router.put("/profile", updateMyProfile);
router.get("/subjects", getMySubjects);
router.get("/students/:classId", getStudentsByClass);
router.post("/attendance", markAttendance);
router.get("/filled-attendance", getMyFilledAttendance);
router.get("/attendance/:subjectId/:date", getAttendanceByDate);
router.get("/attendance/report/:subjectId", getAttendanceReport);
router.delete(
  "/attendance/:subjectId/:classId/:date/:lectureNumber",
  deleteAttendance
);

module.exports = router;
