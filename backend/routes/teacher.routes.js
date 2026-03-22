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
  deleteAttendanceById,
  selfAssignLecture,
  getMyLectures,
  getMyAssignments,
  deleteMyLecture,
  getClasses,
  getSubjectsByClass,
  getLectureStudents,
  markLectureAttendance,
  getPendingAttendanceLectures,
  updateMyLecture,
  getStudentAttendanceStats,
} = require("../controllers/teacher.controller");
const { protect, authorize, attachInstitute } = require("../middleware/auth.middleware");

// All routes require authentication and teacher role
router.use(protect);
router.use(authorize("teacher"));
router.use(attachInstitute);

router.get("/profile", getMyProfile);
router.put("/profile", updateMyProfile);
router.get("/subjects", getMySubjects);
router.get("/students/:classId", getStudentsByClass);
router.get("/students/:id/attendance", getStudentAttendanceStats);
router.post("/attendance", markAttendance);
router.get("/filled-attendance", getMyFilledAttendance);
router.get("/attendance/report/:subjectId", getAttendanceReport);
router.get("/attendance/:subjectId/:date", getAttendanceByDate);
router.delete("/attendance/:lectureId", deleteAttendanceById);
router.delete(
  "/attendance/:subjectId/:classId/:date/:lectureNumber",
  deleteAttendance
);

// Lecture scheduling routes
router.route("/lectures")
  .get(getMyLectures)
  .post(selfAssignLecture);

router.route("/lectures/:id")
  .put(updateMyLecture)
  .delete(deleteMyLecture);
router.get("/lectures/:id/students", getLectureStudents);
router.post("/lectures/:id/attendance", markLectureAttendance);

// Pending attendance list
router.get("/attendance-lectures", getPendingAttendanceLectures);

// Teacher subject assignments (no date)
router.get("/assignments", getMyAssignments);

// Class & subject lookup for self-assignment
router.get("/classes", getClasses);
router.get("/classes/:classId/subjects", getSubjectsByClass);

module.exports = router;

