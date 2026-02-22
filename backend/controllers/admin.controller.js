const User = require("../models/User.model");
const Student = require("../models/Student.model");
const Teacher = require("../models/Teacher.model");
const Class = require("../models/Class.model");
const Subject = require("../models/Subject.model");
const Attendance = require("../models/Attendance.model");
const TeacherAssignment = require("../models/TeacherAssignment.model");
const Department = require("../models/Department.model");
const Course = require("../models/Course.model");
const Counter = require("../models/Counter.model");
const { isValidObjectId } = require("../utils/validation");

// ... existing code ...

// @desc    Create course
// @route   POST /api/admin/courses
// @access  Private/Admin
exports.createCourse = async (req, res) => {
  try {
    const { name, code, department, description, duration, semesters } = req.body;

    if (!name || !code || !department) {
      return res.status(400).json({ success: false, message: "Name, Code, and Department are required" });
    }

    const course = await Course.create({
      name,
      code: code.toUpperCase(),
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
    const { activeOnly, department } = req.query; // department can be a comma-separated string
    const query = {};

    if (activeOnly === 'true') {
      query.isActive = true;
    }

    if (department) {
      const deptIds = department.split(',');
      query.department = { $in: deptIds };
    }

    const courses = await Course.find(query)
      .populate("department", "name code");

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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid Course ID" });
    }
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

    if (!name || !email) {
      return res.status(400).json({ success: false, message: "Name and Email are required" });
    }

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Invalid email format" });
    }

    if (phone && !/^\d{10}$/.test(phone)) {
      return res.status(400).json({ success: false, message: "Phone number must be 10 digits" });
    }

    // Auto-generate roll number if not provided
    let finalRollNumber = rollNumber;
    if (!finalRollNumber) {
      const counter = await Counter.findOneAndUpdate(
        { id: "student_roll_number" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      finalRollNumber = `STU${String(counter.seq).padStart(4, "0")}`;
    }

    // Auto-generate default password if not provided (format: rollNumber123)
    const finalPassword = password || `${finalRollNumber.toLowerCase()}123`;

    // Get course from class if classId is provided
    let courseId = undefined;
    if (classId) {
      const classObj = await Class.findById(classId);
      if (classObj) {
        courseId = classObj.course;
      }
    }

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
      class: classId || undefined,
      division: division || undefined,
      department: department || undefined,
      course: courseId || undefined,
      year: year || undefined,
      semester: semester || undefined,
      dateOfBirth: dateOfBirth || undefined,
      address: address || undefined,
      parentContact: parentContact || undefined,
      lastSemesterUpdate: new Date(),
    });

    const populatedStudent = await Student.findById(student._id)
      .populate("userId", "name email phone isActive")
      .populate("class", "name")
      .populate("department", "name")
      .populate("course", "name code");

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
    const { search, courseId, classId, department, year, semester, division } = req.query;

    const query = {};

    // Determine if search term is numeric (for strictly numeric fields)
    const isNumericSearch = search && !isNaN(search);

    // Search functionality
    let studentQuery = {};

    // Helper to handle 'none' value for filtering null/undefined
    const handleNoneFilter = (val) => {
      if (val === 'none') return { $in: [null, undefined, ""] };
      return val;
    };

    if (courseId) {
      if (courseId === 'none') {
        studentQuery.class = { $in: [null, undefined] };
      } else {
        // If courseId is provided, we need to find students whose class has this course
        const classesInCourse = await Class.find({ course: courseId }).select('_id');
        const classIds = classesInCourse.map(c => c._id);
        studentQuery.class = { $in: classIds };
      }
    }

    if (department) studentQuery.department = handleNoneFilter(department);
    if (year) studentQuery.year = handleNoneFilter(year);
    if (semester) studentQuery.semester = handleNoneFilter(semester);
    if (division) studentQuery.division = handleNoneFilter(division);

    // Handle students with no class assignment (Legacy/Convenience)
    if (req.query.unassigned === 'true') {
      studentQuery.class = { $in: [null, undefined] };
    }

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
      .populate("class")
      .populate("department", "name")
      .populate("course", "name code");

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get next roll number
// @route   GET /api/admin/students/next-roll-number
// @access  Private/Admin
exports.getNextRollNumber = async (req, res) => {
  try {
    const { courseId, year, semester, division } = req.query;

    if (!courseId || !year || !semester || !division) {
      return res.status(400).json({ success: false, message: "Course, Year, Semester, and Division are required" });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // Pattern: CourseCode_YEAR_SEM_DIVISION_NUMBER
    const prefix = `${course.code}_${year}_${semester}_${division}_`;
    const regex = new RegExp(`^${prefix}(\\d+)$`);

    const nextSeq = await Counter.findOneAndUpdate(
      { id: prefix },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );

    // If there's an existing max in DB that is higher than our counter, we should sync
    // But for simplicity in this migration, we assume the counter will handle it.
    // In a real migration, we'd seed the Counter table first.

    const nextNumber = nextSeq.seq.toString().padStart(3, '0');
    const nextRollNumber = `${prefix}${nextNumber}`;

    res.status(200).json({
      success: true,
      nextRollNumber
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

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid Student ID" });
    }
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
    if (rollNumber !== undefined) student.rollNumber = rollNumber;

    // Handle Class and Department assignment
    const providedClassId = classId || req.body.class;
    if (providedClassId !== undefined) { // Check if classId was explicitly provided
      if (providedClassId && providedClassId !== "") {
        const classObj = await Class.findById(providedClassId);
        if (classObj) {
          student.class = classObj._id;
          student.department = classObj.department;
          student.course = classObj.course; // Update course from class
        } else {
          // If classId is provided but not found, or invalid, set to undefined
          student.class = undefined;
          // Optionally, you might want to clear department too if class is cleared
          // student.department = undefined;
        }
      } else if (providedClassId === "") { // Explicitly clearing the class
        student.class = undefined;
        // student.department = undefined; // Clear department if class is cleared
      }
    }

    // Direct updates for other fields (handle empty strings as undefined)
    if (department !== undefined) student.department = department || undefined;
    if (year !== undefined) student.year = year || undefined;
    if (semester !== undefined) student.semester = semester || undefined;
    if (division !== undefined) student.division = division || undefined;
    if (dateOfBirth !== undefined) student.dateOfBirth = dateOfBirth || undefined;
    if (address !== undefined) student.address = address || undefined;
    if (parentContact !== undefined) student.parentContact = parentContact || undefined;

    await student.save();

    const updatedStudent = await Student.findById(student._id)
      .populate("userId", "name email phone isActive")
      .populate("class")
      .populate("department", "name")
      .populate("course", "name code");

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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid Student ID" });
    }
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    // Delete user account
    await User.findByIdAndDelete(student.userId);

    // Delete associated attendance records
    await Attendance.deleteMany({ student: req.params.id });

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
      course,
      qualification,
      specialization,
    } = req.body;

    if (!name || !email || !department) {
      return res.status(400).json({ success: false, message: "Name, Email, and Department are required" });
    }

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Invalid email format" });
    }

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
      department: Array.isArray(department) ? department : [department],
      course: course ? (Array.isArray(course) ? course : [course]) : [],
      qualification,
      specialization,
    });

    const populatedTeacher = await Teacher.findById(teacher._id).populate(
      "userId subjects"
    ).populate("department", "name");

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
      .populate("subjects")
      .populate("department", "name")
      .populate("course", "name code");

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
    const {
      name,
      email,
      employeeId,
      department,
      course,
      qualification,
      specialization,
      phone,
    } = req.body;

    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found" });
    }

    // Update user details
    const user = await User.findById(teacher.userId);
    if (user) {
      user.name = name || user.name;
      user.email = email || user.email;
      user.phone = phone || user.phone;
      await user.save();
    }

    // Update teacher details
    teacher.employeeId = employeeId || teacher.employeeId;
    if (department) teacher.department = Array.isArray(department) ? department : [department];
    if (course) teacher.course = Array.isArray(course) ? course : [course];
    teacher.qualification = qualification || teacher.qualification;
    teacher.specialization = specialization || teacher.specialization;

    await teacher.save();

    const updatedTeacher = await Teacher.findById(teacher._id)
      .populate("userId", "name email phone isActive")
      .populate("subjects")
      .populate("department", "name")
      .populate("course", "name code");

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
    const { name, department, course, year, semester, division, academicYear } = req.body;

    if (!name || !department || !course || !year || !semester || !division || !academicYear) {
      return res.status(400).json({ success: false, message: "All class details are required" });
    }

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
    const { includeInactive } = req.query;

    // By default, showing only active classes unless includeInactive is true
    // However, keeping backward compatibility if needed, but per requirements:
    // "By default, the Class List page should display only active classes"
    // So if includeInactive is NOT 'true', we filter by isActive: true

    const query = {};
    if (includeInactive !== 'true') {
      query.isActive = true;
    }

    const classes = await Class.find(query)
      .populate("department", "name code")
      .populate("course", "name code")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: classes.length,
      classes,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update class status (Activate/Deactivate)
// @route   PUT /api/admin/classes/:id/status
// @access  Private/Admin
exports.updateClassStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (isActive === undefined) {
      return res.status(400).json({ success: false, message: "isActive status is required" });
    }

    const classData = await Class.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    );

    if (!classData) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    res.status(200).json({
      success: true,
      class: classData,
      message: `Class ${isActive ? 'activated' : 'deactivated'} successfully`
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
    const { name, code, department, course, credits, classes } = req.body;

    if (!name || !code || !department) {
      return res.status(400).json({ success: false, message: "Name, Code, and Department are required" });
    }

    // Check for duplicate subject name within the SAME course
    const existingSubject = await Subject.findOne({ name, course });
    if (existingSubject) {
      return res.status(400).json({
        success: false,
        message: "Subject with this name already exists in the selected course"
      });
    }

    const subject = await Subject.create({
      name,
      code: code.toUpperCase(),
      department,
      course,
      credits,
      classes
    });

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
    const { teacherId, subjectId, classId, year, semester, academicYear, date, timeSlot } =
      req.body;

    if (!teacherId || !subjectId || !classId || !academicYear || !date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: "Teacher, Subject, Class, Academic Year, Date, and Time Slot are required",
      });
    }

    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    // Check if this teacher is already booked at this date + timeSlot
    const teacherConflict = await TeacherAssignment.findOne({
      teacherId,
      date: normalizedDate,
      timeSlot,
    });

    if (teacherConflict) {
      return res.status(409).json({
        success: false,
        message: `This teacher already has a lecture scheduled at ${timeSlot} on this date`,
      });
    }

    // Check if this class already has a lecture at this date + timeSlot
    const classConflict = await TeacherAssignment.findOne({
      classId,
      date: normalizedDate,
      timeSlot,
    });

    if (classConflict) {
      return res.status(409).json({
        success: false,
        message: `This class already has a lecture scheduled at ${timeSlot} on this date`,
      });
    }

    // Auto-resolve year/semester from class if not provided
    let resolvedYear = year;
    let resolvedSemester = semester;
    if ((!resolvedYear || !resolvedSemester) && classId) {
      const classObj = await Class.findById(classId);
      if (classObj) {
        resolvedYear = classObj.year;
        resolvedSemester = classObj.semester;
      }
    }

    const assignment = await TeacherAssignment.create({
      teacherId,
      subjectId,
      classId,
      year: resolvedYear,
      semester: resolvedSemester,
      academicYear,
      date: normalizedDate,
      timeSlot,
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
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A scheduling conflict was detected. Please check the date, time slot, teacher, and class.",
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all teacher assignments
// @route   GET /api/admin/teacher-assignments
// @access  Private/Admin
exports.getAllTeacherAssignments = async (req, res) => {
  try {
    const { teacherId, date } = req.query;

    const filter = {};
    if (teacherId) filter.teacherId = teacherId;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      filter.date = d;
    }

    const assignments = await TeacherAssignment.find(filter)
      .populate({
        path: "teacherId",
        populate: { path: "userId", select: "name email" },
      })
      .populate("subjectId")
      .populate("classId")
      .sort({ date: 1, timeSlot: 1 });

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
    const { name, code, description } = req.body;

    if (!name || !code) {
      return res.status(400).json({ success: false, message: "Department Name and Code are required" });
    }

    const department = await Department.create({
      name,
      code: code.toUpperCase(),
      description
    });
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

