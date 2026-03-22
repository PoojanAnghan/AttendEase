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
  updateClassStatus,
  deleteClass,
  getClassMembers,
  createSubject,
  getAllSubjects,
  updateSubject,
  deleteSubject,
  getDepartmentSummary,
  getAttendanceStats,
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
  deleteCourse,
  getCourseSummary,
  importStudents,
  exportStudents,
  importTeachers,
  exportTeachers,
  getStudentAttendanceStats,
  getTeacherLectures
} = require("../controllers/admin.controller");
const {
  getEligibleStudents,
  previewPromotion,
  executePromotion,
  getPromotionHistory,
  getPromotionLogDetails
} = require("../controllers/promotion.controller");
const { protect, authorize, attachInstitute } = require("../middleware/auth.middleware");

// Apply protection and admin authorization to all routes
router.use(protect);
router.use(authorize('admin', 'institute_owner'));
router.use(attachInstitute);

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
router.post("/students/import", importStudents);
router.get("/students/export", exportStudents);
router.get("/students/:id/attendance", getStudentAttendanceStats);

// Promotion routes
router.get("/promotion/eligible", getEligibleStudents);
router.post("/promotion/preview", previewPromotion);
router.post("/promotion/execute", executePromotion);
router.get("/promotion/history", getPromotionHistory);
router.get("/promotion/history/:id", getPromotionLogDetails);



// Teacher routes
router.route("/teachers")
  .get(getAllTeachers)
  .post(createTeacher);

router.route("/teachers/:id")
  .put(updateTeacher)
  .delete(deleteTeacher);

router.post("/teachers/import", importTeachers);
router.get("/teachers/export", exportTeachers);
router.get("/teachers/:id/lectures", getTeacherLectures);

// Class routes
router.route("/classes")
  .get(getAllClasses)
  .post(createClass);

router.route("/classes/:id")
  .get(getClassMembers)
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

router.get("/departments/:id/summary", getDepartmentSummary);

router.route("/departments/:id")
  .get(getDepartmentById)
  .put(updateDepartment)
  .delete(deleteDepartment);

// Course routes
router.route("/courses")
  .get(getAllCourses)
  .post(createCourse);

router.get("/courses/:id/summary", getCourseSummary);

router.route("/courses/:id")
  .get(getCourseById)
  .put(updateCourse)
  .delete(deleteCourse);

router.route("/classes/:id/status").put(updateClassStatus);

module.exports = router;
