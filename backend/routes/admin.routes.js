const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  createStudent,
  getAllStudents,
  updateStudent,
  getNextRollNumber,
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
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  createCourse,
  getAllCourses,
  getCourseById,
  updateCourse,
  deleteCourse
} = require("../controllers/admin.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

// User routes
router.get("/users", getAllUsers);

// Student routes
router.route("/students")
  .get(getAllStudents)
  .post(createStudent);

router.route("/students/:id")
  .put(updateStudent)
  .delete(deleteStudent);

router.get("/students/next-roll-number", getNextRollNumber);

router.put("/students/auto-progress", autoProgressSemesters);

// Teacher routes
router.route("/teachers")
  .get(getAllTeachers)
  .post(createTeacher);

router.route("/teachers/:id")
  .put(updateTeacher)
  .delete(deleteTeacher);

// Class routes
router.route("/classes")
  .get(getAllClasses)
  .post(createClass);

router.route("/classes/:id")
  .put(updateClass)
  .delete(deleteClass);

// Subject routes
router.route("/subjects")
  .get(getAllSubjects)
  .post(createSubject);

router.route("/subjects/:id")
  .put(updateSubject)
  .delete(deleteSubject);

// Teacher Assignment routes
router.route("/teacher-assignments")
  .get(getAllTeacherAssignments)
  .post(createTeacherAssignment);

router.delete("/teacher-assignments/:id", deleteTeacherAssignment);

// Stats routes
router.get("/attendance/stats", getAttendanceStats);

// Department routes
router.route("/departments")
  .get(getAllDepartments)
  .post(createDepartment);

router.route("/departments/:id")
  .get(getDepartmentById)
  .put(updateDepartment)
  .delete(deleteDepartment);

// Course routes
router.route("/courses")
  .get(getAllCourses)
  .post(createCourse);

router.route("/courses/:id")
  .get(getCourseById)
  .put(updateCourse)
  .delete(deleteCourse);

module.exports = router;
