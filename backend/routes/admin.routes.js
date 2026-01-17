const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  createStudent,
  getAllStudents,
  updateStudent,
  deleteStudent,
  createTeacher,
  getAllTeachers,
  updateTeacher,
  deleteTeacher,
  createClass,
  getAllClasses,
  updateClass,
  deleteClass,
  createSubject,
  getAllSubjects,
  updateSubject,
  deleteSubject,
  getAttendanceStats,
  autoProgressSemesters,
  createTeacherAssignment,
  getAllTeacherAssignments,
  deleteTeacherAssignment,
} = require("../controllers/admin.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

// All routes require authentication and admin role
router.use(protect);
router.use(authorize("admin"));

// User routes
router.get("/users", getAllUsers);

// Student routes
router.route("/students").get(getAllStudents).post(createStudent);

router.route("/students/:id").put(updateStudent).delete(deleteStudent);

// Teacher routes
router.route("/teachers").get(getAllTeachers).post(createTeacher);

router.route("/teachers/:id").put(updateTeacher).delete(deleteTeacher);

// Class routes
router.route("/classes").get(getAllClasses).post(createClass);

router.route("/classes/:id").put(updateClass).delete(deleteClass);

// Subject routes
router.route("/subjects").get(getAllSubjects).post(createSubject);

router.route("/subjects/:id").put(updateSubject).delete(deleteSubject);

// Attendance stats
router.get("/attendance/stats", getAttendanceStats);

// Auto-progress semesters
router.put("/students/auto-progress", autoProgressSemesters);

// Teacher assignments
router
  .route("/teacher-assignments")
  .get(getAllTeacherAssignments)
  .post(createTeacherAssignment);

router.route("/teacher-assignments/:id").delete(deleteTeacherAssignment);

module.exports = router;
