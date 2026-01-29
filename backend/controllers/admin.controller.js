const User = require("../models/User.model");
const Student = require("../models/Student.model");
const Teacher = require("../models/Teacher.model");
const Class = require("../models/Class.model");
const Subject = require("../models/Subject.model");
const Attendance = require("../models/Attendance.model");
const TeacherAssignment = require("../models/TeacherAssignment.model");
const Department = require("../models/Department.model");
const Course = require("../models/Course.model");

// ... existing code ...

// @desc    Create course
// @route   POST /api/admin/courses
// @access  Private/Admin
exports.createCourse = async (req, res) => {
  try {
    const { name, code, department, description, duration, semesters } = req.body;

    const course = await Course.create({
      name,
      code,
      department,
      description,
      duration,
      semesters
    });

    const populatedCourse = await Course.findById(course._id).populate("department");

    res.status(201).json({
      success: true,
      course: populatedCourse,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Course code already exists" });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all courses
// @route   GET /api/admin/courses
// @access  Private/Admin
exports.getAllCourses = async (req, res) => {
  try {
    const { activeOnly } = req.query;
    const query = activeOnly === 'true' ? { isActive: true } : {};

    const courses = await Course.find(query).populate("department", "name code");

    res.status(200).json({
      success: true,
      count: courses.length,
      courses,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get singular course
// @route   GET /api/admin/courses/:id
// @access  Private/Admin
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate("department", "name code");

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update course
// @route   PUT /api/admin/courses/:id
// @access  Private/Admin
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("department", "name code");

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Course code already exists" });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete course
// @route   DELETE /api/admin/courses/:id
// @access  Private/Admin
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // Check if any classes are using this course (Future implementation)
    // const existingClasses = await Class.findOne({ course: req.params.id });
    // if (existingClasses) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Cannot delete course because it has associated classes",
    //   });
    // }

    await Course.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Course deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create student
// @route   POST /api/admin/students
// @access  Private/Admin
exports.createStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      rollNumber,
      classId,
      division,
      department,
      year,
      semester,
      dateOfBirth,
      address,
      parentContact,
    } = req.body;

    // Auto-generate roll number if not provided
    let finalRollNumber = rollNumber;
    if (!finalRollNumber) {
      const lastStudent = await Student.findOne().sort({ createdAt: -1 });
      const lastNumber = lastStudent
        ? parseInt(lastStudent.rollNumber.replace(/\D/g, ""))
        : 0;
      finalRollNumber = `STU${String(lastNumber + 1).padStart(4, "0")}`;
    }

    // Auto-generate default password if not provided (format: rollNumber123)
    const finalPassword = password || `${finalRollNumber.toLowerCase()}123`;

    // Create user account
    const user = await User.create({
      name,
      email,
      password: finalPassword,
      phone,
      role: "student",
    });

    // Create student profile
    const student = await Student.create({
      userId: user._id,
      rollNumber: finalRollNumber,
      class: classId,
      division,
      department,
      year,
      semester,
      dateOfBirth,
      address,
      parentContact,
      plainPassword: finalPassword,
      lastSemesterUpdate: new Date(),
    });

    const populatedStudent = await Student.findById(student._id).populate(
      "userId class"
    );

    res.status(201).json({
      success: true,
      student: populatedStudent,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all students
// @route   GET /api/admin/students
// @access  Private/Admin
exports.getAllStudents = async (req, res) => {
  try {
    const { search, classId, department, year, semester } = req.query;

    const query = {};

    // Determine if search term is numeric (for strictly numeric fields)
    const isNumericSearch = search && !isNaN(search);

    // Search functionality
    if (search) {
      const searchRegex = new RegExp(search, "i");

      // If search is numeric, include numeric fields in the $or array
      // Otherwise, only search string fields
      const searchConditions = [
        { "userId.name": searchRegex },
        { "userId.email": searchRegex },
        { rollNumber: searchRegex }
      ];

      // Note: If you have other numeric fields to search, add conditional checks here.
      // But typically name/email/rollNumber covers most needs. 
      // Mongoose might cast string regex to fail on number fields if not careful, 
      // but 'rollNumber' is a String in the model usually. 
      // Let's assume userId is populated, so we need to filter on populated fields.
      // Filtering on populated fields in Mongoose requires a slightly different approach 
      // or using aggregate.
      // However, a simple approach for 'userId.name' with find() requires using 
      // aggregate or filtering in memory if we really want to search populated docs efficiently without aggregate.
      // BUT for simplicity in this codebase which uses standard .find(),
      // searching on populated fields like 'userId.name' isn't directly possible 
      // inside the top-level query unless we use aggregate lookup.

      // ALTERNATIVE STRATEGY:
      // Since we need to filter by name/email (which are on User), we have two options:
      // 1. Aggregate.
      // 2. Find matching Users first, then find Students with those userIds.

      // Let's go with Approach 2: Find Users first if search is present.
    }

    // --- REVISED APPROACH FOR MANAGEABLE COMPLEXITY ---
    // 1. Build Student filters (direct fields)
    // 2. Build User filters (if search involves name/email)

    let studentQuery = {};

    if (classId) studentQuery.class = classId;
    if (department) studentQuery.department = department;
    if (year) studentQuery.year = year;
    if (semester) studentQuery.semester = semester;

    if (search) {
      const searchRegex = new RegExp(search, "i");

      // Find users matching name or email
      const users = await User.find({
        $or: [{ name: searchRegex }, { email: searchRegex }]
      }).select('_id');

      const userIds = users.map(u => u._id);

      // Add to student query: 
      // Match EITHER (userId in found users) OR (rollNumber matches regex)
      studentQuery.$or = [
        { userId: { $in: userIds } },
        { rollNumber: searchRegex }
      ];
    }

    const students = await Student.find(studentQuery)
      .populate("userId", "name email phone isActive")
      .populate("class");

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update student
// @route   PUT /api/admin/students/:id
// @access  Private/Admin
exports.updateStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      classId,
      rollNumber,
      division,
      department,
      year,
      semester,
      dateOfBirth,
      address,
      parentContact,
    } = req.body;

    let student = await Student.findById(req.params.id);

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    // Update User related fields
    if (name || email || phone) {
      const userUpdate = {};
      if (name) userUpdate.name = name;
      if (email) userUpdate.email = email;
      if (phone) userUpdate.phone = phone;

      await User.findByIdAndUpdate(student.userId, userUpdate, {
        new: true,
        runValidators: true,
      });
    }

    // Update Student fields
    // fields that are direct updates
    if (rollNumber) student.rollNumber = rollNumber;
    if (dateOfBirth) student.dateOfBirth = dateOfBirth;
    if (address) student.address = address;
    if (parentContact) student.parentContact = parentContact;

    // Handle Class Change and Denormalized Fields
    // If classId is provided and different from current, OR if it's the same but we want to ensure consistency
    // We prioritize consistency.
    const newClassId = classId || req.body.class; // Handle potential naming differences

    if (newClassId && newClassId.toString() !== student.class.toString()) {
      const classObj = await Class.findById(newClassId);
      if (!classObj) {
        return res
          .status(404)
          .json({ success: false, message: "Class not found" });
      }

      student.class = classObj._id;
      student.department = classObj.department;
      student.year = classObj.year;
      student.semester = classObj.semester;
      student.division = classObj.division;

      // If we change class, we might need to reset division if the new class has a fixed division, 
      // but usually the class object determines the division.
      // If the frontend also sent 'division' or others, the classObj values should likely take precedence 
      // for department/year/semester to ensure consistency with the class.
    } else {
      // If class didn't change, but other fields like division were manually sent
      if (division) student.division = division;
      if (department) student.department = department; // allow manual override if class not changing? Better to trust class.
      if (year) student.year = year;
      if (semester) student.semester = semester;
    }

    await student.save();

    const updatedStudent = await Student.findById(student._id)
      .populate("userId", "name email phone isActive")
      .populate("class");

    res.status(200).json({
      success: true,
      student: updatedStudent,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete student
// @route   DELETE /api/admin/students/:id
// @access  Private/Admin
exports.deleteStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    // Delete user account
    await User.findByIdAndDelete(student.userId);

    // Delete student profile
    await Student.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Student deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create teacher
// @route   POST /api/admin/teachers
// @access  Private/Admin
exports.createTeacher = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      employeeId,
      department,
      qualification,
      specialization,
    } = req.body;

    // Auto-generate employee ID if not provided
    let finalEmployeeId = employeeId;
    if (!finalEmployeeId) {
      const lastTeacher = await Teacher.findOne().sort({ createdAt: -1 });
      const lastNumber = lastTeacher
        ? parseInt(lastTeacher.employeeId.replace(/\D/g, ""))
        : 0;
      finalEmployeeId = `TCH${String(lastNumber + 1).padStart(4, "0")}`;
    }

    // Auto-generate default password if not provided (format: employeeId123)
    const finalPassword = password || `${finalEmployeeId.toLowerCase()}123`;

    // Create user account
    const user = await User.create({
      name,
      email,
      password: finalPassword,
      phone,
      role: "teacher",
    });

    // Create teacher profile
    const teacher = await Teacher.create({
      userId: user._id,
      employeeId: finalEmployeeId,
      department,
      qualification,
      specialization,
      plainPassword: finalPassword,
    });

    const populatedTeacher = await Teacher.findById(teacher._id).populate(
      "userId subjects"
    );

    res.status(201).json({
      success: true,
      teacher: populatedTeacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all teachers
// @route   GET /api/admin/teachers
// @access  Private/Admin
exports.getAllTeachers = async (req, res) => {
  try {
    const teachers = await Teacher.find()
      .populate("userId", "name email phone isActive")
      .populate("subjects");

    res.status(200).json({
      success: true,
      count: teachers.length,
      teachers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update teacher
// @route   PUT /api/admin/teachers/:id
// @access  Private/Admin
exports.updateTeacher = async (req, res) => {
  try {
    const { name, email, phone, department, qualification, specialization } =
      req.body;

    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found" });
    }

    if (name || email || phone) {
      await User.findByIdAndUpdate(
        teacher.userId,
        {
          ...(name && { name }),
          ...(email && { email }),
          ...(phone && { phone }),
        },
        { new: true, runValidators: true }
      );
    }

    if (department !== undefined) teacher.department = department;
    if (qualification !== undefined) teacher.qualification = qualification;
    if (specialization !== undefined) teacher.specialization = specialization;

    await teacher.save();

    const updatedTeacher = await Teacher.findById(teacher._id)
      .populate("userId", "name email phone isActive")
      .populate("subjects");

    res.status(200).json({
      success: true,
      teacher: updatedTeacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete teacher
// @route   DELETE /api/admin/teachers/:id
// @access  Private/Admin
exports.deleteTeacher = async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found" });
    }

    await User.findByIdAndDelete(teacher.userId);
    await Teacher.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Teacher deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create class
// @route   POST /api/admin/classes
// @access  Private/Admin
exports.createClass = async (req, res) => {
  console.log('Request Received from admin to create a class.')
  try {
    console.log('Trying to add class')
    const classData = await Class.create(req.body);
    console.log(req.body)

    res.status(201).json({
      success: true,
      class: classData,
    });
  } catch (error) {
    console.log('Server Error 500')
    console.log(error)
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all classes
// @route   GET /api/admin/classes
// @access  Private/Admin
exports.getAllClasses = async (req, res) => {
  try {
    const classes = await Class.find()
      .populate("department", "name code")
      .populate("course", "name code");

    res.status(200).json({
      success: true,
      count: classes.length,
      classes,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update class
// @route   PUT /api/admin/classes/:id
// @access  Private/Admin
exports.updateClass = async (req, res) => {
  try {
    const classData = await Class.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!classData) {
      return res
        .status(404)
        .json({ success: false, message: "Class not found" });
    }

    res.status(200).json({ success: true, class: classData });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete class
// @route   DELETE /api/admin/classes/:id
// @access  Private/Admin
exports.deleteClass = async (req, res) => {
  try {
    const classData = await Class.findByIdAndDelete(req.params.id);

    if (!classData) {
      return res
        .status(404)
        .json({ success: false, message: "Class not found" });
    }

    res.status(200).json({
      success: true,
      message: "Class deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, course } = req.body;

    // Check for duplicate subject name within the SAME course
    const existingSubject = await Subject.findOne({ name, course });
    if (existingSubject) {
      return res.status(400).json({
        success: false,
        message: "Subject with this name already exists in the selected course"
      });
    }

    const subject = await Subject.create(req.body);

    const populatedSubject = await Subject.findById(subject._id)
      .populate("classes")
      .populate("department")
      .populate("course");

    res.status(201).json({
      success: true,
      subject: populatedSubject,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Subject code already exists" });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const { name, course } = req.body;

    // If name or course is being updated, check for uniqueness
    if (name || course) {
      const subjectToUpdate = await Subject.findById(req.params.id);
      if (!subjectToUpdate) {
        return res.status(404).json({ success: false, message: "Subject not found" });
      }

      const newName = name || subjectToUpdate.name;
      const newCourse = course || subjectToUpdate.course;

      // Check if ANOTHER subject exists with same name & course
      const duplicate = await Subject.findOne({
        name: newName,
        course: newCourse,
        _id: { $ne: req.params.id }
      });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: "Subject with this name already exists in the selected course"
        });
      }
    }

    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("classes")
      .populate("department")
      .populate("course");

    if (!subject) {
      return res
        .status(404)
        .json({ success: false, message: "Subject not found" });
    }

    res.status(200).json({ success: true, subject });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Subject code already exists" });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete subject
// @route   DELETE /api/admin/subjects/:id
// @access  Private/Admin
exports.deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);

    if (!subject) {
      return res
        .status(404)
        .json({ success: false, message: "Subject not found" });
    }

    res.status(200).json({
      success: true,
      message: "Subject deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all subjects
// @route   GET /api/admin/subjects
// @access  Private/Admin
exports.getAllSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find()
      .populate("classes")
      .populate("department", "name")
      .populate("course", "name code");

    res.status(200).json({
      success: true,
      count: subjects.length,
      subjects,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance statistics
// @route   GET /api/admin/attendance/stats
// @access  Private/Admin
exports.getAttendanceStats = async (req, res) => {
  try {
    const totalAttendance = await Attendance.countDocuments();
    const presentCount = await Attendance.countDocuments({ status: "present" });
    const absentCount = await Attendance.countDocuments({ status: "absent" });
    const lateCount = await Attendance.countDocuments({ status: "late" });

    res.status(200).json({
      success: true,
      stats: {
        total: totalAttendance,
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        percentage:
          totalAttendance > 0
            ? ((presentCount / totalAttendance) * 100).toFixed(2)
            : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Auto-update student semesters (called by cron job or manually)
// @route   PUT /api/admin/students/auto-progress
// @access  Private/Admin
exports.autoProgressSemesters = async (req, res) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    // Find students whose semester hasn't been updated in 6 months
    const studentsToUpdate = await Student.find({
      lastSemesterUpdate: { $lte: sixMonthsAgo },
      isActive: true,
    });

    const updates = [];
    for (const student of studentsToUpdate) {
      let newSemester = student.semester + 1;
      let newYear = student.year;

      // If semester > 2, move to next year
      if (newSemester > 2) {
        newSemester = 1;
        newYear += 1;
      }

      // Don't progress beyond final year (e.g., 3rd year for BCA)
      if (newYear <= 3) {
        student.semester = newSemester;
        student.year = newYear;
        student.lastSemesterUpdate = new Date();
        await student.save();
        updates.push({
          rollNumber: student.rollNumber,
          newYear: newYear,
          newSemester: newSemester,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `${updates.length} students progressed to next semester`,
      updates,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Assign teacher to subject (with class and semester)
// @route   POST /api/admin/teacher-assignments
// @access  Private/Admin
exports.createTeacherAssignment = async (req, res) => {
  try {
    const { teacherId, subjectId, classId, year, semester, academicYear } =
      req.body;

    // Check if assignment already exists
    const existingAssignment = await TeacherAssignment.findOne({
      teacherId,
      subjectId,
      classId,
      year,
      semester,
    });

    if (existingAssignment) {
      return res.status(400).json({
        success: false,
        message: "This assignment already exists",
      });
    }

    const assignment = await TeacherAssignment.create({
      teacherId,
      subjectId,
      classId,
      year,
      semester,
      academicYear,
    });

    const populatedAssignment = await TeacherAssignment.findById(assignment._id)
      .populate("teacherId")
      .populate("subjectId")
      .populate("classId");

    res.status(201).json({
      success: true,
      assignment: populatedAssignment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all teacher assignments
// @route   GET /api/admin/teacher-assignments
// @access  Private/Admin
exports.getAllTeacherAssignments = async (req, res) => {
  try {
    const { teacherId } = req.query;

    const filter = teacherId ? { teacherId } : {};

    const assignments = await TeacherAssignment.find(filter)
      .populate({
        path: "teacherId",
        populate: { path: "userId", select: "name email" },
      })
      .populate("subjectId")
      .populate("classId");

    res.status(200).json({
      success: true,
      count: assignments.length,
      assignments,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete teacher assignment
// @route   DELETE /api/admin/teacher-assignments/:id
// @access  Private/Admin
exports.deleteTeacherAssignment = async (req, res) => {
  try {
    const assignment = await TeacherAssignment.findByIdAndDelete(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Assignment deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create department
// @route   POST /api/admin/departments
// @access  Private/Admin
exports.createDepartment = async (req, res) => {
  try {
    const department = await Department.create(req.body);
    res.status(201).json({
      success: true,
      department,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all departments
// @route   GET /api/admin/departments
// @access  Private/Admin
exports.getAllDepartments = async (req, res) => {
  try {
    const { activeOnly } = req.query;
    const filter = activeOnly === 'true' ? { isActive: true } : {};

    const departments = await Department.find(filter);
    res.status(200).json({
      success: true,
      count: departments.length,
      departments,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get department by ID
// @route   GET /api/admin/departments/:id
// @access  Private/Admin
exports.getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found"
      });
    }

    res.status(200).json({
      success: true,
      department,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update department
// @route   PUT /api/admin/departments/:id
// @access  Private/Admin
exports.updateDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found"
      });
    }

    res.status(200).json({
      success: true,
      department,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete department
// @route   DELETE /api/admin/departments/:id
// @access  Private/Admin
exports.deleteDepartment = async (req, res) => {
  try {
    // Check if department is referenced by any entities
    const classCount = await Class.countDocuments({ department: req.params.id });
    const subjectCount = await Subject.countDocuments({ department: req.params.id });
    const teacherCount = await Teacher.countDocuments({ department: req.params.id });
    const studentCount = await Student.countDocuments({ department: req.params.id });

    if (classCount > 0 || subjectCount > 0 || teacherCount > 0 || studentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department. It is referenced by ${classCount} classes, ${subjectCount} subjects, ${teacherCount} teachers, and ${studentCount} students.`,
      });
    }

    const department = await Department.findByIdAndDelete(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Department deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

