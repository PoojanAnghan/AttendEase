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
  selfAssignLecture,
  getMyLectures,
  deleteMyLecture,
  getClasses,
  getSubjectsByClass,
  getLectureStudents,
  markLectureAttendance,
  getPendingAttendanceLectures,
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

// Lecture scheduling routes
router.route("/lectures")
  .get(getMyLectures)
  .post(selfAssignLecture);

router.delete("/lectures/:id", deleteMyLecture);
router.get("/lectures/:id/students", getLectureStudents);
router.post("/lectures/:id/attendance", markLectureAttendance);

// Pending attendance list
router.get("/attendance-lectures", getPendingAttendanceLectures);

// Class & subject lookup for self-assignment
router.get("/classes", getClasses);
router.get("/classes/:classId/subjects", getSubjectsByClass);

module.exports = router;

