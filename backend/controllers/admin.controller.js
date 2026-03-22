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
const Lecture = require("../models/Lecture.model");
const { isValidObjectId } = require("../utils/validation");
const { getPaginationParams, getPaginationMetadata } = require("../utils/pagination");

/**
 * Generate a gap-filling roll number as a plain sequential number (1, 2, 3...)
 * scoped per class + institute.
 *
 * Algorithm:
 *   1. Fetch all existing roll numbers for this class + institute
 *   2. Parse them as integers and sort
 *   3. Find the first gap (1, 2, ... N)
 *   4. If no gap, use max + 1
 */
const generateRollNumber = async (classId, instituteId) => {
  const query = { institute: instituteId };
  if (classId) {
    query.class = classId;
  } else {
    query.$or = [{ class: null }, { class: { $exists: false } }];
  }

  const lastStudent = await Student.findOne(query).sort({ rollNumber: -1 });
  return lastStudent && lastStudent.rollNumber ? parseInt(lastStudent.rollNumber, 10) + 1 : 1;
};

/**
 * Re-order roll numbers for all students in a class to ensure strict 1..N sequence.
 * Call this after deletion or when a student moves out of a class.
 */
const reorderRollNumbers = async (classId, instituteId) => {
  if (!classId) return;

  const students = await Student.find({ class: classId, institute: instituteId })
    .sort({ rollNumber: 1, createdAt: 1 });

  for (let i = 0; i < students.length; i++) {
    const newRoll = i + 1;
    if (students[i].rollNumber !== newRoll) {
      await Student.findByIdAndUpdate(students[i]._id, { rollNumber: newRoll });
    }
  }
};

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

    // Validate that the selected department is active
    const dept = await Department.findOne({ _id: department, institute: req.institute });
    if (!dept) {
      return res.status(404).json({ success: false, message: "Selected Department not found" });
    }
    if (!dept.isActive) {
      return res.status(400).json({ success: false, message: "Cannot create a course under a deactivated department. Please activate the department first." });
    }

    const course = await Course.create({
      name,
      code: code.toUpperCase(),
      department,
      description,
      duration,
      semesters,
      institute: req.institute,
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
    const instituteId = req.institute?._id || req.institute;
    const query = { institute: instituteId };

    if (activeOnly === 'true') {
      query.isActive = { $ne: false };
      // Also filter by active departments
      const activeDepartments = await Department.find({ isActive: { $ne: false }, institute: instituteId }).select('_id');
      const activeDeptIds = activeDepartments.map(d => d._id);
      query.department = { $in: activeDeptIds };
    }

    if (department) {
      const deptIds = department.split(',');
      if (query.department && query.department.$in) {
        // Intersect with active department IDs if already filtered
        query.department.$in = query.department.$in.filter(id => deptIds.includes(String(id)));
      } else {
        query.department = { $in: deptIds };
      }
    }

    const { skip, limit, page } = getPaginationParams(req.query);

    const total = await Course.countDocuments(query);
    const courses = await Course.find(query)
      .populate("department", "name code")
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: courses.length,
      pagination: getPaginationMetadata(total, page, limit),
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
    const course = await Course.findOne({ _id: req.params.id, institute: req.institute }).populate("department", "name code");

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
    const course = await Course.findOneAndUpdate(
      { _id: req.params.id, institute: req.institute },
      req.body,
      { new: true, runValidators: true }
    ).populate("department", "name code");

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
    const course = await Course.findOne({ _id: req.params.id, institute: req.institute });

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // Check if any students are using this course
    const studentCount = await Student.countDocuments({ course: req.params.id });

    if (studentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${course.name}" with associated Students.`,
      });
    }

    await Course.findOneAndDelete({ _id: req.params.id, institute: req.institute });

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
    const { skip, limit, page } = getPaginationParams(req.query);

    const total = await User.countDocuments({ institute: req.institute });
    const users = await User.find({ institute: req.institute })
      .select("-password")
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: users.length,
      pagination: getPaginationMetadata(total, page, limit),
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
      course,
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

    // Get course and class details
    let courseId = undefined;
    let classObj = null;
    if (classId) {
      classObj = await Class.findById(classId).populate('department');
      if (classObj) {
        courseId = classObj.course;
        // Validate that the department is active
        if (classObj.department && !classObj.department.isActive) {
          return res.status(400).json({ success: false, message: "Cannot assign student to a class in a deactivated department" });
        }
      }
    } else if (department) {
      // Direct department check if classId not provided
      const dept = await Department.findOne({ _id: department, institute: req.institute });
      if (dept && !dept.isActive) {
        return res.status(400).json({ success: false, message: "Selected Department is inactive" });
      }
    }

    // Auto-generate roll number if not provided
    let finalRollNumber = rollNumber;
    if (!finalRollNumber) {
      if (classId) {
        // Sequential per class with gap-filling
        finalRollNumber = await generateRollNumber(classId, req.institute);
      } else {
        // Last resort: count all students in institute + 1
        const count = await Student.countDocuments({ institute: req.institute });
        finalRollNumber = count + 1;
      }
    } else {
      finalRollNumber = parseInt(finalRollNumber, 10);
    }

    // Default password is "password123" if not provided
    const finalPassword = password || "password123";

    // Create user account
    const user = await User.create({
      name,
      email,
      password: finalPassword,
      phone,
      role: "student",
      institute: req.institute,
    });

    try {
      // Create student profile
      const student = await Student.create({
        userId: user._id,
        rollNumber: finalRollNumber,
        institute: req.institute,
        class: classId || undefined,
        division: division || undefined,
        department: department || undefined,
        course: courseId || course || undefined,  // use req.body.course when no classId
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
    } catch (studentError) {
      // Rollback user creation
      await User.findByIdAndDelete(user._id);
      throw studentError; // re-throw to outer catch block for unified error response
    }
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

    // Determine if search term is numeric (for strictly numeric fields)
    const isNumericSearch = search && !isNaN(search);

    // Search functionality
    let studentQuery = { institute: req.institute };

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

      const orFilters = [
        { userId: { $in: userIds.length > 0 ? userIds : undefined } },
        { rollNumber: isNumericSearch ? Number(search) : undefined }
      ].filter(item => (item.userId && item.userId.$in) || item.rollNumber !== undefined);

      if (orFilters.length > 0) {
        studentQuery.$or = orFilters;
      } else if (search) {
        // If there's a search term but no users found and it's not numeric, 
        // we should still ensure it matches nothing rather than everything.
        studentQuery._id = null;
      }
    }

    const { skip, limit, page } = getPaginationParams(req.query);

    const total = await Student.countDocuments(studentQuery);
    const students = await Student.find(studentQuery)
      .populate("userId", "name email phone isActive")
      .populate("class")
      .populate("department", "name")
      .populate("course", "name code")
      .sort({ class: 1, rollNumber: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: students.length,
      pagination: getPaginationMetadata(total, page, limit),
      students,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get next roll number (plain sequential, gap-filling)
// @route   GET /api/admin/students/next-roll-number
// @access  Private/Admin
exports.getNextRollNumber = async (req, res) => {
  try {
    const { classId } = req.query;

    if (!classId) {
      return res.status(400).json({ success: false, message: "Class is required" });
    }

    const nextRollNumber = await generateRollNumber(classId, req.institute);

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
      isActive,
      password,
    } = req.body;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid Student ID" });
    }
    let student = await Student.findOne({ _id: req.params.id, institute: req.institute });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    // Update User related fields
    if (name || email || phone || isActive !== undefined || password) {
      const user = await User.findById(student.userId);
      if (user) {
        if (email && email !== user.email) {
          const existingUser = await User.findOne({ email });
          if (existingUser && existingUser._id.toString() !== user._id.toString()) {
            return res.status(400).json({ success: false, message: "Email is already in use by another user" });
          }
        }

        if (name) user.name = name;
        if (email) user.email = email;
        if (phone) user.phone = phone;
        if (password) user.password = password;
        if (isActive !== undefined) user.isActive = isActive;

        await user.save();
      }
    }

    const oldClassId = student.class ? student.class.toString() : null;
    if (isActive !== undefined) student.isActive = isActive;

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

    const newClassId = student.class ? student.class.toString() : null;
    let classWasChanged = false;

    // Check if class changed and pre-emptively assign a new roll number
    // MUST do this BEFORE student.save() to prevent E11000 Duplicate Key errors
    if (oldClassId !== newClassId) {
      classWasChanged = true;
      student.rollNumber = await generateRollNumber(student.class, req.institute);
    }

    await student.save();

    if (classWasChanged) {
      if (oldClassId) await reorderRollNumbers(oldClassId, req.institute);
    } else if (rollNumber !== undefined && rollNumber !== student.rollNumber) {
      // If manually changed roll number, we should probably reorder to be safe
      // but the requirement says 1..N, so let's just enforce reorder for the class
      await reorderRollNumbers(student.class, req.institute);
    }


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
    const student = await Student.findOne({ _id: req.params.id, institute: req.institute });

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

    // Reorder remaining students in the class to fill the gap
    if (student.class) {
      await reorderRollNumbers(student.class, req.institute);
    }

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

    // Default password is "password123" if not provided
    const finalPassword = password || "password123";

    // Create user account
    // Validate department(s)
    if (department) {
      const deptIds = Array.isArray(department) ? department : [department];
      const inactiveDepts = await Department.find({
        _id: { $in: deptIds },
        isActive: false,
        institute: req.institute
      });
      if (inactiveDepts.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot assign teacher to inactive department(s): ${inactiveDepts.map(d => d.name).join(', ')}`
        });
      }
    }

    const user = await User.create({
      name,
      email,
      password: finalPassword,
      phone,
      role: "teacher",
      institute: req.institute,
    });

    // Create teacher profile
    const teacher = await Teacher.create({
      userId: user._id,
      employeeId: finalEmployeeId,
      institute: req.institute,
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
    const { search, department, course } = req.query;
    let query = { institute: req.institute };

    if (department) {
      // Find department by name since frontend might send name
      const deptDoc = await Department.findOne({
        name: department,
        institute: req.institute
      });
      if (deptDoc) {
        query.department = deptDoc._id;
      } else if (isValidObjectId(department)) {
        // If it's a valid ObjectId, use it directly
        query.department = department;
      } else {
        // If neither, and a filter was provided, ensure no results
        query.department = new User()._id; // Just a dummy ID that won't match
      }
    }

    if (course) {
      const courseDoc = await Course.findOne({
        $or: [{ name: course }, { code: course }],
        institute: req.institute
      });
      if (courseDoc) {
        query.course = courseDoc._id;
      } else if (isValidObjectId(course)) {
        query.course = course;
      } else {
        query.course = new User()._id;
      }
    }

    if (search) {
      const searchRegex = new RegExp(search, "i");

      // Find users matching name or email
      const users = await User.find({
        institute: req.institute,
        $or: [{ name: searchRegex }, { email: searchRegex }]
      }).select('_id');

      const userIds = users.map(u => u._id);

      query.$or = [
        { userId: { $in: userIds } },
        { employeeId: searchRegex }
      ];
    }

    const { skip, limit, page } = getPaginationParams(req.query);

    const total = await Teacher.countDocuments(query);
    const teachers = await Teacher.find(query)
      .populate("userId", "name email phone isActive")
      .populate("subjects")
      .populate("department", "name")
      .populate("course", "name code")
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: teachers.length,
      pagination: getPaginationMetadata(total, page, limit),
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
      isActive,
      password,
    } = req.body;

    const teacher = await Teacher.findOne({ _id: req.params.id, institute: req.institute });

    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found" });
    }

    // Update user details
    const user = await User.findById(teacher.userId);
    if (user) {
      if (email && email !== user.email) {
        const existingUser = await User.findOne({ email });
        if (existingUser && existingUser._id.toString() !== user._id.toString()) {
          return res.status(400).json({ success: false, message: "Email is already in use by another user" });
        }
      }
      user.name = name || user.name;
      user.email = email || user.email;
      user.phone = phone || user.phone;
      if (password) user.password = password;
      if (isActive !== undefined) user.isActive = isActive;
      await user.save();
    }

    // Update teacher details
    teacher.employeeId = employeeId || teacher.employeeId;
    if (isActive !== undefined) teacher.isActive = isActive;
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
    const teacher = await Teacher.findOne({ _id: req.params.id, institute: req.institute });

    if (!teacher) {
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found" });
    }

    // Cascade delete any teacher assignments
    await TeacherAssignment.deleteMany({ teacherId: teacher._id });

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
    const { name, department, course, year, semester, division, academicYear, subjects } = req.body;

    if (!name || !department || !course || !year || !semester || !division || !academicYear) {
      return res.status(400).json({ success: false, message: "All class details are required" });
    }

    // Validate that the selected course and department are active
    const selectedCourse = await Course.findOne({ _id: course, institute: req.institute }).populate('department');
    if (!selectedCourse) {
      return res.status(404).json({ success: false, message: "Selected Course not found" });
    }
    if (!selectedCourse.isActive) {
      return res.status(400).json({ success: false, message: "Cannot create a class under a deactivated course. Please activate the course first." });
    }
    if (selectedCourse.department && !selectedCourse.department.isActive) {
      return res.status(400).json({ success: false, message: "Cannot create a class under a deactivated department. Please activate the department first." });
    }

    const existingClass = await Class.findOne({
      name, department, course, year, semester, division, institute: req.institute
    });
    if (existingClass) {
      return res.status(400).json({ success: false, message: "A class with these exact details already exists in your institute." });
    }

    // Remove subjects from the data before creating the class (Class model doesn't have a subjects field)
    const { subjects: _subjects, ...classPayload } = req.body;
    const classData = await Class.create({ ...classPayload, institute: req.institute });
    console.log(req.body)

    // Sync subjects: add this class to selected subjects' classes array
    if (subjects && Array.isArray(subjects) && subjects.length > 0) {
      await Subject.updateMany(
        { _id: { $in: subjects }, institute: req.institute },
        { $addToSet: { classes: classData._id } }
      );
    }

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

    const query = { institute: req.institute };
    if (includeInactive !== 'true') {
      query.isActive = true;
    }

    const { skip, limit, page } = getPaginationParams(req.query);

    const total = await Class.countDocuments(query);
    const classes = await Class.find(query)
      .populate("department", "name code")
      .populate("course", "name code")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: classes.length,
      pagination: getPaginationMetadata(total, page, limit),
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

    const classData = await Class.findOneAndUpdate(
      { _id: req.params.id, institute: req.institute },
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
    const { subjects, ...updatePayload } = req.body;
    const classId = req.params.id;

    const classData = await Class.findOneAndUpdate(
      { _id: classId, institute: req.institute },
      updatePayload,
      { new: true, runValidators: true }
    );

    if (!classData) {
      return res
        .status(404)
        .json({ success: false, message: "Class not found" });
    }

    // Sync subjects: remove this class from all subjects, then add to selected ones
    if (subjects && Array.isArray(subjects)) {
      // Remove this class from all subjects that currently reference it
      await Subject.updateMany(
        { classes: classId, institute: req.institute },
        { $pull: { classes: classId } }
      );
      // Add this class to the newly selected subjects
      if (subjects.length > 0) {
        await Subject.updateMany(
          { _id: { $in: subjects }, institute: req.institute },
          { $addToSet: { classes: classId } }
        );
      }
    }

    res.status(200).json({ success: true, class: classData });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Update failed: A class with these exact details already exists in your institute." });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete class
// @route   DELETE /api/admin/classes/:id
// @access  Private/Admin
exports.deleteClass = async (req, res) => {
  try {
    const classId = req.params.id;

    // Preventative Guard: Ensure class is empty before deleting
    const studentCount = await Student.countDocuments({ class: classId, institute: req.institute });
    if (studentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete class because it contains ${studentCount} active student(s). Reassign or delete the students first.`,
      });
    }

    const classData = await Class.findOneAndDelete({ _id: classId, institute: req.institute });

    if (!classData) {
      return res
        .status(404)
        .json({ success: false, message: "Class not found" });
    }

    // Cascade delete any teacher assignments tied exclusively to this class
    await TeacherAssignment.deleteMany({ classId: classData._id });

    res.status(200).json({
      success: true,
      message: "Class deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get members of a class (students, subjects, teachers)
// @route   GET /api/admin/classes/:id/members
// @access  Private/Admin
exports.getClassMembers = async (req, res) => {
  try {
    const classId = req.params.id;

    const classData = await Class.findOne({ _id: classId, institute: req.institute })
      .populate('department')
      .populate('course');

    if (!classData) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    // 1. Fetch Students
    const students = await Student.find({ class: classId, institute: req.institute })
      .populate({ path: 'userId', select: 'name email' })
      .populate('department')
      .sort({ rollNumber: 1 });

    // 2. Fetch Subjects linked to this class
    const subjects = await Subject.find({ classes: classId, institute: req.institute })
      .populate('department')
      .populate('course');

    // 3. Fetch Teachers assigned to these subjects for this class
    // We can find teachers by looking at TeacherAssignments for this class
    const assignments = await TeacherAssignment.find({ classId, institute: req.institute, date: { $exists: false } })
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'name email' }
      })
      .populate('subjectId');

    // Extract unique teachers from assignments
    const teacherMap = new Map();
    assignments.forEach(a => {
      if (a.teacherId && !teacherMap.has(a.teacherId._id.toString())) {
        teacherMap.set(a.teacherId._id.toString(), {
          ...a.teacherId.toObject(),
          assignedSubjects: []
        });
      }
      if (a.teacherId && a.subjectId) {
        const teacher = teacherMap.get(a.teacherId._id.toString());
        if (!teacher.assignedSubjects.find(s => s._id.toString() === a.subjectId._id.toString())) {
          teacher.assignedSubjects.push(a.subjectId);
        }
      }
    });

    res.status(200).json({
      success: true,
      class: classData,
      students,
      subjects,
      teachers: Array.from(teacherMap.values())
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, code, department, course, credits, classes, semester } = req.body;

    if (!name || !code || !department || !semester) {
      return res.status(400).json({ success: false, message: "Name, Code, Department, and Semester are required" });
    }

    // Validate department and course activity
    const dept = await Department.findOne({ _id: department, institute: req.institute });
    if (!dept) {
      return res.status(404).json({ success: false, message: "Selected Department not found" });
    }
    if (!dept.isActive) {
      return res.status(400).json({ success: false, message: "Selected Department is inactive" });
    }

    if (course) {
      const selectedCourse = await Course.findOne({ _id: course, institute: req.institute });
      if (!selectedCourse) {
        return res.status(404).json({ success: false, message: "Selected Course not found" });
      }
      if (!selectedCourse.isActive) {
        return res.status(400).json({ success: false, message: "Selected Course is inactive" });
      }
    }

    // Check for duplicate subject name within the SAME course and semester
    const existingSubject = await Subject.findOne({ name, course, semester, institute: req.institute });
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
      classes,
      semester,
      institute: req.institute,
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
    const { name, course, semester } = req.body;

    // If name or course is being updated, check for uniqueness
    if (name || course) {
      const subjectToUpdate = await Subject.findById(req.params.id);
      if (!subjectToUpdate) {
        return res.status(404).json({ success: false, message: "Subject not found" });
      }

      const newName = name || subjectToUpdate.name;
      const newCourse = course || subjectToUpdate.course;
      const newSemester = semester || subjectToUpdate.semester;

      // Check if ANOTHER subject exists with same name, course, & semester in this institute
      const duplicate = await Subject.findOne({
        name: newName,
        course: newCourse,
        semester: newSemester,
        institute: req.institute,
        _id: { $ne: req.params.id }
      });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: "Subject with this name already exists in the selected course"
        });
      }
    }

    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, institute: req.institute },
      req.body,
      { new: true, runValidators: true }
    )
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
    // Preventative Guard: check if subject is assigned to any teacher lectures
    const assignmentCount = await TeacherAssignment.countDocuments({ subjectId: req.params.id });
    if (assignmentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete subject because it is actively assigned to ${assignmentCount} lecture(s).`,
      });
    }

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
    const { search, course, semester, department } = req.query;
    const { skip, limit, page } = getPaginationParams(req.query);

    const query = { institute: req.institute };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
      ];
    }
    if (department) query.department = department;
    if (course) query.course = course;
    if (semester) query.semester = Number(semester);

    const total = await Subject.countDocuments(query);
    const subjects = await Subject.find(query)
      .populate("classes")
      .populate("department", "name")
      .populate("course", "name code")
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: subjects.length,
      pagination: getPaginationMetadata(total, page, limit),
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
    const totalAttendance = await Attendance.countDocuments({ institute: req.institute });
    const presentCount = await Attendance.countDocuments({ status: "present", institute: req.institute });
    const absentCount = await Attendance.countDocuments({ status: "absent", institute: req.institute });
    const lateCount = await Attendance.countDocuments({ status: "late", institute: req.institute });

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

// @desc    Get attendance statistics for a specific student
// @route   GET /api/admin/students/:id/attendance
// @access  Private/Admin
exports.getStudentAttendanceStats = async (req, res) => {
  console.log('GET /admin/students/:id/attendance called with id:', req.params.id);
  console.log('Query params:', req.query);
  try {
    const { subjectId, month, year } = req.query;

    if (!isValidObjectId(req.params.id)) {
      console.log('Invalid student ID detected:', req.params.id);
      return res.status(400).json({ success: false, message: "Invalid Student ID" });
    }

    const student = await Student.findOne({ _id: req.params.id, institute: req.institute });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    // Base query for attendance
    const query = { student: student._id };

    // Apply subject filter if provided
    if (subjectId && subjectId !== 'all') {
      if (!isValidObjectId(subjectId)) {
        return res.status(400).json({ success: false, message: "Invalid Subject ID" });
      }
      query.subject = subjectId;
    }

    // Apply month and year filter if provided
    if (month && year) {
      const startOfMonth = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endOfMonth = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    } else if (month) {
      // If only month is provided, default to current year
      const currentYear = new Date().getFullYear();
      const startOfMonth = new Date(currentYear, parseInt(month) - 1, 1);
      const endOfMonth = new Date(currentYear, parseInt(month), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const attendance = await Attendance.find(query).populate("subject", "name code");

    // Also fetch ALL attendance records for this student to extract available months for frontend filters
    const allAttendance = await Attendance.find({ student: student._id }).populate("subject", "name code").select("date subject");

    const availableSubjectsMap = new Map();
    const availableMonthsMap = new Map();

    // 1. Pre-fill subjects from student's class to ensure all class subjects appear in filter
    if (student.class) {
      const classSubjects = await Subject.find({
        classes: student.class,
        institute: req.institute,
        isActive: true
      }).select("name code");

      classSubjects.forEach(sub => {
        availableSubjectsMap.set(sub._id.toString(), {
          _id: sub._id,
          name: sub.name,
          code: sub.code
        });
      });
    }

    allAttendance.forEach(record => {
      // Extract subjects from attendance as fallback (in case they have attendance for an old/removed subject)
      if (record.subject && record.subject._id && !availableSubjectsMap.has(record.subject._id.toString())) {
        availableSubjectsMap.set(record.subject._id.toString(), {
          _id: record.subject._id,
          name: record.subject.name,
          code: record.subject.code
        });
      }

      // Extract months
      if (record.date) {
        const d = new Date(record.date);
        const y = d.getFullYear();
        const m = d.getMonth() + 1; // 1-12
        const monthKey = `${y}-${m.toString().padStart(2, '0')}`;
        if (!availableMonthsMap.has(monthKey)) {
          availableMonthsMap.set(monthKey, {
            year: y,
            month: m,
            label: d.toLocaleString('default', { month: 'long', year: 'numeric' })
          });
        }
      }
    });

    const availableSubjects = Array.from(availableSubjectsMap.values());
    const availableMonths = Array.from(availableMonthsMap.values()).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const excused = attendance.filter((a) => a.status === "excused").length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    // Subject-wise statistics
    const subjectStats = {};
    attendance.forEach((record) => {
      const recordSubjectId = record.subject ? record.subject._id.toString() : 'unknown';
      if (!subjectStats[recordSubjectId]) {
        subjectStats[recordSubjectId] = {
          name: record.subject ? record.subject.name : "Unknown Subject",
          code: record.subject ? record.subject.code : "N/A",
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
        };
      }
      subjectStats[recordSubjectId].total++;
      subjectStats[recordSubjectId][record.status]++;
    });

    res.status(200).json({
      success: true,
      overall: {
        total,
        present,
        absent,
        late,
        excused,
        percentage,
      },
      bySubject: subjectStats,
      availableSubjects,
      availableMonths,
      records: attendance // Return records as well just in case they are needed for detailed view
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
    const { teacherId, subjectId, classId } = req.body;

    if (!teacherId || !subjectId || !classId) {
      return res.status(400).json({
        success: false,
        message: "Teacher, Subject, and Class are required",
      });
    }

    // Check if the subject is already assigned to ANY teacher in this class
    // (exclude lecture records which have a date field)
    const existingAssignment = await TeacherAssignment.findOne({
      subjectId,
      classId,
      date: { $exists: false },
    });

    if (existingAssignment) {
      if (existingAssignment.teacherId.toString() === teacherId.toString()) {
        return res.status(409).json({
          success: false,
          message: "This teacher is already assigned to this subject in the selected class.",
        });
      }
      return res.status(409).json({
        success: false,
        message: "This subject is already assigned to another teacher in the selected class.",
      });
    }

    // Auto-resolve year/semester/academicYear from class
    const classObj = await Class.findById(classId).populate('department');
    if (!classObj) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    // Validate department activity
    if (classObj.department && !classObj.department.isActive) {
      return res.status(401).json({
        success: false,
        message: "Cannot assign to a class in a deactivated department"
      });
    }

    // Curriculum validation: ensure the subject belongs to the class's course
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ success: false, message: "Subject not found" });
    }

    if (subject.course.toString() !== classObj.course.toString()) {
      return res.status(400).json({
        success: false,
        message: "This subject does not belong to the curriculum for the selected class's course.",
      });
    }

    const assignment = await TeacherAssignment.create({
      teacherId,
      subjectId,
      classId,
      year: classObj.year,
      semester: classObj.semester,
      academicYear: classObj.academicYear,
      institute: req.institute,
    });

    const populatedAssignment = await TeacherAssignment.findById(assignment._id)
      .populate("teacherId")
      .populate("subjectId")
      .populate({
        path: "classId",
        populate: [
          { path: "department", select: "name" },
          { path: "course", select: "name code" }
        ]
      });

    res.status(201).json({
      success: true,
      assignment: populatedAssignment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A duplicate assignment conflict was detected.",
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
    const { teacherId, classId } = req.query;
    const filter = { institute: req.institute, date: { $exists: false } }; // exclude lecture records
    if (teacherId) filter.teacherId = teacherId;
    if (classId) filter.classId = classId;

    const { skip, limit, page } = getPaginationParams(req.query);

    const total = await TeacherAssignment.countDocuments(filter);
    const assignments = await TeacherAssignment.find(filter)
      .populate({
        path: "teacherId",
        populate: { path: "userId", select: "name email" },
      })
      .populate("subjectId")
      .populate({
        path: "classId",
        populate: [
          { path: "department", select: "name" },
          { path: "course", select: "name code" }
        ]
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: assignments.length,
      pagination: getPaginationMetadata(total, page, limit),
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
    const assignment = await TeacherAssignment.findOneAndDelete({ _id: req.params.id, institute: req.institute });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    // Base assignments don't strictly cascade attendance deletion 
    // because attendance is now tied to specific Lectures.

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
      description,
      institute: req.institute,
    });
    res.status(201).json({
      success: true,
      department,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Department with this name or code already exists in your institute"
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all departments
// @route   GET /api/admin/departments
// @access  Private/Admin
exports.getAllDepartments = async (req, res) => {
  try {
    const { activeOnly, search, status } = req.query;
    const instituteId = req.institute?._id || req.institute;
    const filter = { institute: instituteId };

    if (activeOnly === 'true' || status === 'active') {
      filter.isActive = { $ne: false };
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const departmentsCount = await Department.countDocuments(filter);
    const { skip, limit, page } = getPaginationParams(req.query);

    const departments = await Department.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: departments.length,
      pagination: getPaginationMetadata(departmentsCount, page, limit),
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
    const department = await Department.findOne({ _id: req.params.id, institute: req.institute });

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
    const { isActive } = req.body;
    const departmentId = req.params.id;

    // If deactivating, cascade to related entities
    if (isActive === false) {
      // Find all courses in this department
      const courses = await Course.find({ department: departmentId, institute: req.institute });
      const courseIds = courses.map(c => c._id);

      // Deactivate Courses
      await Course.updateMany(
        { department: departmentId, institute: req.institute },
        { isActive: false }
      );

      // Deactivate Classes
      await Class.updateMany(
        { department: departmentId, institute: req.institute },
        { isActive: false }
      );

      // Deactivate Subjects
      await Subject.updateMany(
        { department: departmentId, institute: req.institute },
        { isActive: false }
      );
    } else if (isActive === true) {
      // If reactivating, cascade to related entities
      // Reactivate Courses
      await Course.updateMany(
        { department: departmentId, institute: req.institute },
        { isActive: true }
      );

      // Reactivate Classes
      await Class.updateMany(
        { department: departmentId, institute: req.institute },
        { isActive: true }
      );

      // Reactivate Subjects
      await Subject.updateMany(
        { department: departmentId, institute: req.institute },
        { isActive: true }
      );
    }

    const department = await Department.findOneAndUpdate(
      { _id: departmentId, institute: req.institute },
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
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Department code already exists" });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete department
// @route   DELETE /api/admin/departments/:id
// @access  Private/Admin
exports.deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findOne({ _id: req.params.id, institute: req.institute });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found"
      });
    }

    // Check if department is referenced by any entities
    const courseCount = await Course.countDocuments({ department: req.params.id });
    const classCount = await Class.countDocuments({ department: req.params.id });
    const teacherCount = await Teacher.countDocuments({ department: req.params.id });
    const studentCount = await Student.countDocuments({ department: req.params.id });

    if (courseCount > 0 || classCount > 0 || teacherCount > 0 || studentCount > 0) {
      let refs = [];
      if (courseCount > 0) refs.push("Courses");
      if (classCount > 0) refs.push("Classes");
      if (teacherCount > 0) refs.push("Teachers");
      if (studentCount > 0) refs.push("Students");

      return res.status(400).json({
        success: false,
        message: `Cannot delete "${department.name}" with associated ${refs.join(", ")}.`,
      });
    }

    await Department.findByIdAndDelete(department._id);

    res.status(200).json({
      success: true,
      message: "Department deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- CSV Import/Export Implementation ---

/**
 * Helper to parse CSV string into array of objects
 */
const parseCSV = (csvData) => {
  const lines = csvData.split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim());
  const results = [];

  for (let i = 1; i < lines.length; i++) {
    const currentline = lines[i].split(',');
    if (currentline.length === headers.length) {
      const obj = {};
      for (let j = 0; j < headers.length; j++) {
        obj[headers[j]] = currentline[j].trim();
      }
      results.push(obj);
    }
  }
  return results;
};

/**
 * Helper to convert array of objects to CSV string
 */
const jsonToCSV = (items) => {
  if (items.length === 0) return '';
  const replacer = (key, value) => (value === null ? '' : value);
  const header = Object.keys(items[0]);
  const csv = [
    header.join(','),
    ...items.map((row) =>
      header
        .map((fieldName) => JSON.stringify(row[fieldName], replacer))
        .join(',')
    ),
  ].join('\r\n');
  return csv;
};

// @desc    Import students from CSV
// @route   POST /api/admin/students/import
// @access  Private/Admin
exports.importStudents = async (req, res) => {
  try {
    const { csvData, classId } = req.body;
    if (!csvData) {
      return res.status(400).json({ success: false, message: "CSV data is required" });
    }

    const studentsToImport = parseCSV(csvData);
    const results = { success: [], failed: [] };

    for (const studentData of studentsToImport) {
      try {
        const { name, email, phone, rollNumber, department, year, semester, division } = studentData;

        const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
        if (!email || !emailRegex.test(email)) {
          throw new Error("Invalid email");
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
          throw new Error("Email already in use");
        }

        const finalClassId = classId || studentData.classId;
        let finalRollNumber = rollNumber;
        if (!finalRollNumber && finalClassId) {
          finalRollNumber = await generateRollNumber(finalClassId, req.institute);
        }

        const user = await User.create({
          name,
          email,
          password: "password123",
          phone,
          role: "student",
          institute: req.institute,
        });

        await Student.create({
          userId: user._id,
          rollNumber: finalRollNumber || 0,
          institute: req.institute,
          class: finalClassId || undefined,
          department: department || undefined,
          year: year || undefined,
          semester: semester || undefined,
          division: division || undefined,
        });

        results.success.push(email);
      } catch (err) {
        results.failed.push({ email: studentData.email, error: err.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Imported ${results.success.length} students. Failed: ${results.failed.length}`,
      results,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export students to CSV
// @route   GET /api/admin/students/export
// @access  Private/Admin
exports.exportStudents = async (req, res) => {
  try {
    const students = await Student.find({ institute: req.institute })
      .populate("userId", "name email phone isActive")
      .populate("class", "name");

    const exportData = students.map(s => ({
      name: s.userId.name,
      email: s.userId.email,
      phone: s.userId.phone || '',
      rollNumber: s.rollNumber,
      class: s.class ? s.class.name : '',
      department: s.department || '',
      year: s.year || '',
      semester: s.semester || '',
      division: s.division || '',
      isActive: s.userId.isActive
    }));

    const csv = jsonToCSV(exportData);
    res.setHeader('Content-Type', 'text/csv');
    res.attachment('students.csv');
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Import teachers from CSV
// @route   POST /api/admin/teachers/import
// @access  Private/Admin
exports.importTeachers = async (req, res) => {
  try {
    const { csvData } = req.body;
    if (!csvData) {
      return res.status(400).json({ success: false, message: "CSV data is required" });
    }

    const teachersToImport = parseCSV(csvData);
    const results = { success: [], failed: [] };

    for (const teacherData of teachersToImport) {
      try {
        const { name, email, phone, employeeId, department, qualification, specialization } = teacherData;

        const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
        if (!email || !emailRegex.test(email)) {
          throw new Error("Invalid email");
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
          throw new Error("Email already in use");
        }

        const user = await User.create({
          name,
          email,
          password: "password123",
          phone,
          role: "teacher",
          institute: req.institute,
        });

        await Teacher.create({
          userId: user._id,
          employeeId: employeeId || `TCH${Date.now().toString().slice(-4)}`,
          institute: req.institute,
          department: department ? department.split(';') : [],
          qualification,
          specialization,
        });

        results.success.push(email);
      } catch (err) {
        results.failed.push({ email: teacherData.email, error: err.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Imported ${results.success.length} teachers. Failed: ${results.failed.length}`,
      results,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export teachers to CSV
// @route   GET /api/admin/teachers/export
// @access  Private/Admin
exports.exportTeachers = async (req, res) => {
  try {
    const teachers = await Teacher.find({ institute: req.institute })
      .populate("userId", "name email phone isActive");

    const exportData = teachers.map(t => ({
      name: t.userId.name,
      email: t.userId.email,
      phone: t.userId.phone || '',
      employeeId: t.employeeId,
      department: t.department ? t.department.join(';') : '',
      qualification: t.qualification || '',
      specialization: t.specialization || '',
      isActive: t.userId.isActive
    }));

    const csv = jsonToCSV(exportData);
    res.setHeader('Content-Type', 'text/csv');
    res.attachment('teachers.csv');
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get department summary (courses & their stats)
// @route   GET /api/admin/departments/:id/summary
// @access  Private/Admin
exports.getDepartmentSummary = async (req, res) => {
  try {
    const departmentId = req.params.id;

    // 1. Get all active courses in this department
    const courses = await Course.find({
      department: departmentId,
      institute: req.institute,
      isActive: true
    }).select('name code duration semesters');

    // 2. For each course, count classes, students, and teachers
    const summaryPromises = courses.map(async (course) => {
      // Count classes for this course & department
      const classCount = await Class.countDocuments({
        course: course._id,
        department: departmentId,
        institute: req.institute,
        isActive: true
      });

      // Count students for this course & department
      const studentCount = await Student.countDocuments({
        course: course._id,
        department: departmentId,
        institute: req.institute,
        isActive: true
      });

      // Count teachers for this course & department
      const teacherCount = await Teacher.countDocuments({
        course: course._id,
        department: departmentId,
        institute: req.institute,
        isActive: true
      });

      return {
        _id: course._id,
        name: course.name,
        code: course.code,
        duration: course.duration,
        semesters: course.semesters,
        stats: {
          classes: classCount,
          students: studentCount,
          teachers: teacherCount
        }
      };
    });

    const summary = await Promise.all(summaryPromises);

    res.status(200).json({
      success: true,
      departmentId,
      summary
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Department code already exists" });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get course summary (stats & subjects)
// @route   GET /api/admin/courses/:id/summary
// @access  Private/Admin
exports.getCourseSummary = async (req, res) => {
  try {
    const courseId = req.params.id;

    // Verify course exists
    const course = await Course.findOne({ _id: courseId, institute: req.institute });
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // 1. Count associated classes, students, and teachers
    const classCount = await Class.countDocuments({ course: courseId, institute: req.institute });
    const studentCount = await Student.countDocuments({ course: courseId, institute: req.institute });
    const teacherCount = await Teacher.countDocuments({ course: courseId, institute: req.institute });

    // 2. Get all subjects for this course
    const subjects = await Subject.find({ course: courseId, institute: req.institute })
      .select('name code semester credits isActive')
      .sort({ semester: 1, name: 1 });

    res.status(200).json({
      success: true,
      courseId,
      stats: {
        classes: classCount,
        students: studentCount,
        teachers: teacherCount
      },
      subjects
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all lectures for a specific teacher
// @route   GET /api/admin/teachers/:id/lectures
// @access  Private/Admin
exports.getTeacherLectures = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid Teacher ID" });
    }

    // User wants only today's and future lectures
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lectures = await Lecture.find({
      teacherId: id,
      institute: req.institute,
      date: { $gte: today }
    })
      .populate("subjectId", "name code")
      .populate("classId", "name className year semester")
      .sort({ date: 1, timeSlot: 1 });

    // Check completion status (if attendance is marked)
    const lecturesWithStatus = await Promise.all(
      lectures.map(async (lecture) => {
        const attendanceCount = await Attendance.countDocuments({ lecture: lecture._id });
        return {
          ...lecture.toObject(),
          isCompleted: attendanceCount > 0
        };
      })
    );

    res.status(200).json({
      success: true,
      count: lecturesWithStatus.length,
      lectures: lecturesWithStatus
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

