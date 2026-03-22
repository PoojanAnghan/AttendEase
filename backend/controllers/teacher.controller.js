const Attendance = require("../models/Attendance.model");
const Teacher = require("../models/Teacher.model");
const Student = require("../models/Student.model");
const Subject = require("../models/Subject.model");
const TeacherAssignment = require("../models/TeacherAssignment.model");
const Lecture = require("../models/Lecture.model");
const { isValidObjectId } = require("../utils/validation");
const Class = require("../models/Class.model");
const { getPaginationParams, getPaginationMetadata } = require("../utils/pagination");

// @desc    Get teacher's subjects
// @route   GET /api/teacher/subjects
// @access  Private/Teacher
exports.getMySubjects = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });

    if (!teacher) {
      return res
        .status(404)
        .json({ success: false, message: "Teacher profile not found" });
    }

    // Get all assignments for this teacher
    const assignments = await TeacherAssignment.find({
      teacherId: teacher._id,
      isActive: true,
      date: { $exists: false } // Add this filter
    })
      .populate("subjectId")
      .populate("classId");

    // Extract unique subjects with their class info
    const subjectsMap = new Map();
    assignments.forEach((assignment) => {
      if (assignment.subjectId) {
        const subjectId = assignment.subjectId._id.toString();
        if (!subjectsMap.has(subjectId)) {
          subjectsMap.set(subjectId, {
            ...assignment.subjectId.toObject(),
            classes: [],
          });
        }
        // Add class info to the subject
        if (assignment.classId) {
          subjectsMap.get(subjectId).classes.push(assignment.classId);
        }
      }
    });

    const subjects = Array.from(subjectsMap.values());

    res.status(200).json({
      success: true,
      subjects,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get students for a class
// @route   GET /api/teacher/students/:classId
// @access  Private/Teacher
exports.getStudentsByClass = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.classId)) {
      return res.status(400).json({ success: false, message: "Invalid Class ID" });
    }
    const query = {
      class: req.params.classId,
      isActive: true,
    };

    const { skip, limit, page } = getPaginationParams(req.query);
    const total = await Student.countDocuments(query);
    const students = await Student.find(query)
      .populate("userId", "name email")
      .populate("class")
      .sort("rollNumber")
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

// @desc    Mark attendance
// @route   POST /api/teacher/attendance
// @access  Private/Teacher
exports.markAttendance = async (req, res) => {
  try {
    const { attendanceRecords } = req.body; // Array of { studentId, subjectId, classId, date, lectureNumber, status, remarks }

    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res
        .status(404)
        .json({ success: false, message: "Teacher profile not found" });
    }

    const createdAttendance = [];

    for (const record of attendanceRecords) {
      // Validate that the department is active
      const cls = await Class.findById(record.classId).populate('department');
      if (cls && cls.department && !cls.department.isActive) {
        continue; // Skip inactive departments in bulk marking, or error out
      }

      // Normalize date to start of day
      const normalizedDate = new Date(record.date);
      normalizedDate.setHours(0, 0, 0, 0);

      // Check if attendance already exists for this lecture
      const existing = await Attendance.findOne({
        student: record.studentId,
        subject: record.subjectId,
        date: normalizedDate,
        lectureNumber: record.lectureNumber || 1,
      });

      if (existing) {
        // Update existing attendance
        existing.status = record.status;
        existing.remarks = record.remarks;
        existing.modifiedAt = new Date();
        await existing.save();
        createdAttendance.push(existing);
      } else {
        // Create new attendance
        const attendance = await Attendance.create({
          student: record.studentId,
          subject: record.subjectId,
          class: record.classId,
          teacher: teacher._id,
          institute: req.institute,
          date: normalizedDate,
          lectureNumber: record.lectureNumber || 1,
          status: record.status,
          remarks: record.remarks,
        });
        createdAttendance.push(attendance);
      }
    }

    res.status(201).json({
      success: true,
      count: createdAttendance.length,
      attendance: createdAttendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance by subject and date
// @route   GET /api/teacher/attendance/:subjectId/:date
// @access  Private/Teacher
exports.getAttendanceByDate = async (req, res) => {
  try {
    const { subjectId, date } = req.params;

    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    if (!isValidObjectId(req.params.subjectId)) {
      return res.status(400).json({ success: false, message: "Invalid Subject ID" });
    }
    const query = {
      subject: subjectId,
      date: normalizedDate,
    };

    const { skip, limit, page } = getPaginationParams(req.query);
    const total = await Attendance.countDocuments(query);
    const attendance = await Attendance.find(query)
      .populate("student")
      .populate({
        path: "student",
        populate: { path: "userId", select: "name email" },
      })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: attendance.length,
      pagination: getPaginationMetadata(total, page, limit),
      attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance report for a subject
// @route   GET /api/teacher/attendance/report/:subjectId
// @access  Private/Teacher
exports.getAttendanceReport = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const { startDate, endDate, classId } = req.query;

    if (!isValidObjectId(subjectId)) {
      return res.status(400).json({ success: false, message: "Invalid Subject ID" });
    }

    const query = { subject: subjectId };
    if (classId) {
      if (!isValidObjectId(classId)) {
        return res.status(400).json({ success: false, message: "Invalid Class ID" });
      }
      query.class = classId;
    }

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const attendance = await Attendance.find(query)
      .populate({
        path: "student",
        populate: { path: "userId", select: "name email" },
      })
      .sort("date");

    // Initialize statistics per student
    const studentStats = {};

    // If a class is selected, pre-populate all students from that class so they show up even with 0 attendance
    if (classId) {
      const classStudents = await Student.find({ class: classId, institute: req.institute }).populate("userId", "name email");
      classStudents.forEach(student => {
        studentStats[student._id.toString()] = {
          student: student,
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
        };
      });
    }

    attendance.forEach((record) => {
      if (!record.student) return;
      const studentId = record.student._id.toString();

      if (!studentStats[studentId]) {
        studentStats[studentId] = {
          student: record.student,
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
        };
      }

      studentStats[studentId].total++;
      if (studentStats[studentId][record.status] !== undefined) {
        studentStats[studentId][record.status]++;
      }
    });

    // Calculate percentage
    const reportData = Object.values(studentStats).map((stat) => ({
      ...stat,
      percentage:
        stat.total > 0 ? ((stat.present / stat.total) * 100).toFixed(2) : 0,
    }));

    res.status(200).json({
      success: true,
      report: reportData,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get teacher's profile
// @route   GET /api/teacher/profile
// @access  Private/Teacher
exports.getMyProfile = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id })
      .populate("userId", "name email role")
      .populate("institute", "name")
      .populate("department", "name");

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher profile not found",
      });
    }

    res.status(200).json({
      success: true,
      teacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get filled attendance by teacher
// @route   GET /api/teacher/filled-attendance
// @access  Private/Teacher
exports.getMyFilledAttendance = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res
        .status(404)
        .json({ success: false, message: "Teacher profile not found" });
    }

    const { subject, class: classId, date } = req.query;

    const query = { teacher: teacher._id };
    if (subject) query.subject = subject;
    if (classId) query.class = classId;
    if (date) query.date = new Date(date).setHours(0, 0, 0, 0);

    const { skip, limit, page } = getPaginationParams(req.query);
    const total = await Attendance.countDocuments(query);
    const attendance = await Attendance.find(query)
      .populate({
        path: "student",
        populate: { path: "userId", select: "name email" },
      })
      .populate("subject", "name")
      .populate("class", "name className")
      .sort({ date: -1, lectureNumber: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: attendance.length,
      pagination: getPaginationMetadata(total, page, limit),
      attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update teacher's profile
// @route   PUT /api/teacher/profile
// @access  Private/Teacher
exports.updateMyProfile = async (req, res) => {
  try {
    const { name, phone, department, qualification } = req.body;

    const teacher = await Teacher.findOne({ userId: req.user.id });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher profile not found",
      });
    }

    // Update teacher fields
    if (phone !== undefined) teacher.phone = phone;
    if (department !== undefined) teacher.department = department;
    if (qualification !== undefined) teacher.qualification = qualification;

    await teacher.save();

    // Update user name if provided
    if (name) {
      const User = require("../models/User.model");
      await User.findByIdAndUpdate(req.user.id, { name });
    }

    const updatedTeacher = await Teacher.findById(teacher._id)
      .populate("userId", "name email role")
      .populate("department", "name");

    res.status(200).json({
      success: true,
      teacher: updatedTeacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete attendance records
// @route   DELETE /api/teacher/attendance/:subjectId/:classId/:date/:lectureNumber
// @access  Private/Teacher
exports.deleteAttendance = async (req, res) => {
  try {
    const { subjectId, classId, date, lectureNumber } = req.params;

    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher profile not found",
      });
    }

    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    // Delete all attendance records for this lecture
    const result = await Attendance.deleteMany({
      subject: subjectId,
      class: classId,
      date: normalizedDate,
      lectureNumber: parseInt(lectureNumber),
      teacher: teacher._id,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "No attendance records found to delete",
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} attendance record(s)`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete attendance precisely by lecture ID
// @route   DELETE /api/teacher/attendance/:lectureId
// @access  Private/Teacher
exports.deleteAttendanceById = async (req, res) => {
  try {
    const { lectureId } = req.params;

    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const result = await Attendance.deleteMany({
      lecture: lectureId,
      teacher: teacher._id,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: "No attendance records found for this lecture" });
    }

    res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} attendance record(s)`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Teacher self-assigns a lecture
// @route   POST /api/teacher/lectures
// @access  Private/Teacher
exports.selfAssignLecture = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const { classId, subjectId, date, timeSlot, academicYear } = req.body;

    if (!classId || !subjectId || !date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: "Class, subject, date, and time slot are required",
      });
    }

    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Validate that date is not in the past
    if (normalizedDate < today) {
      return res.status(400).json({
        success: false,
        message: "You cannot schedule a lecture in the past",
      });
    }

    // If it is today, validate that the time slot has not already passed
    if (normalizedDate.getTime() === today.getTime()) {
      const currentHour = new Date().getHours();
      const [startHourStr] = timeSlot.split(':');
      const startHour = parseInt(startHourStr, 10);
      
      if (startHour < currentHour) {
        return res.status(400).json({
          success: false,
          message: "You cannot schedule a lecture for a past hour today",
        });
      }
    }

    // Check teacher conflict in Lecture model
    const teacherConflict = await Lecture.findOne({
      teacherId: teacher._id,
      date: normalizedDate,
      timeSlot,
    });

    if (teacherConflict) {
      return res.status(409).json({
        success: false,
        message: `You already have a lecture scheduled at ${timeSlot} on this date`,
      });
    }

    // Check class conflict in Lecture model
    const classConflict = await Lecture.findOne({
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

    // Resolve year and semester from the class
    const classObj = await Class.findById(classId).populate('department');
    if (!classObj) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    // Validate department activity
    if (classObj.department && !classObj.department.isActive) {
      return res.status(401).json({
        success: false,
        message: "Your department has been deactivated. Scheduling is restricted.",
      });
    }

    // Security Check: Verify teacher has an assignment for this subject+class combination
    const hasAssignment = await TeacherAssignment.findOne({
      teacherId: teacher._id,
      subjectId,
      classId,
      date: { $exists: false }
    });

    if (!hasAssignment) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to teach this subject for this class. Please contact your admin.",
      });
    }

    // Security Check 2: Verify the subject actually belongs to the target class's curriculum
    const subjectObj = await Subject.findById(subjectId);
    if (!subjectObj) {
      return res.status(404).json({ success: false, message: "Subject not found" });
    }

    if (subjectObj.course.toString() !== classObj.course.toString()) {
      return res.status(400).json({
        success: false,
        message: "This subject does not belong to the curriculum for the selected class.",
      });
    }

    const currentYear = new Date().getFullYear();
    const dynamicAcademicYear = new Date().getMonth() >= 5 ? `${currentYear}-${currentYear + 1}` : `${currentYear - 1}-${currentYear}`;

    const lecture = await Lecture.create({
      teacherId: teacher._id,
      subjectId,
      classId,
      year: classObj.year,
      semester: classObj.semester,
      academicYear: academicYear || classObj.academicYear || dynamicAcademicYear,
      date: normalizedDate,
      timeSlot,
      institute: req.institute,
    });

    const populatedLecture = await Lecture.findById(lecture._id)
      .populate("subjectId", "name code")
      .populate("classId", "name className year semester division");

    res.status(201).json({
      success: true,
      assignment: populatedLecture,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A scheduling conflict was detected. Please check the date, time slot, and class.",
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get teacher's subject assignments (not lectures — no date/timeSlot)
// @route   GET /api/teacher/assignments
// @access  Private/Teacher
exports.getMyAssignments = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const assignments = await TeacherAssignment.find({
      teacherId: teacher._id,
      isActive: true,
      date: { $exists: false }
    })
      .populate("subjectId", "name code")
      .populate({
        path: "classId",
        populate: [
          { path: "department", select: "name" },
          { path: "course", select: "name code" }
        ]
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: assignments.length,
      assignments,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all lectures for the authenticated teacher
// @route   GET /api/teacher/lectures
// @access  Private/Teacher
exports.getMyLectures = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const { date } = req.query;
    const query = { teacherId: teacher._id, date: { $exists: true, $ne: null } };

    if (date) {
      const normalizedDate = new Date(date);
      normalizedDate.setHours(0, 0, 0, 0);

      const nextDay = new Date(normalizedDate);
      nextDay.setDate(normalizedDate.getDate() + 1);

      query.date = {
        $gte: normalizedDate,
        $lt: nextDay
      };
    }

    const { skip, limit, page } = getPaginationParams(req.query);
    const total = await Lecture.countDocuments(query);
    const lectures = await Lecture.find(query)
      .populate("subjectId", "name code")
      .populate("classId", "name className year semester division")
      .sort({ date: 1, timeSlot: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: lectures.length,
      pagination: getPaginationMetadata(total, page, limit),
      lectures,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Teacher updates their own lecture assignment
// @route   PUT /api/teacher/lectures/:id
// @access  Private/Teacher
exports.updateMyLecture = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const { date, timeSlot } = req.body;

    if (!date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: "Date and time slot are required to update a lecture",
      });
    }

    const lecture = await Lecture.findOne({
      _id: req.params.id,
      teacherId: teacher._id,
    });

    if (!lecture) {
      return res.status(404).json({
        success: false,
        message: "Lecture not found or you do not have permission to edit it",
      });
    }

    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Validate that date is not in the past
    if (normalizedDate < today) {
      return res.status(400).json({
        success: false,
        message: "You cannot reschedule a lecture to the past",
      });
    }

    // If it is today, validate that the time slot has not already passed
    if (normalizedDate.getTime() === today.getTime()) {
      const currentHour = new Date().getHours();
      const [startHourStr] = timeSlot.split(':');
      const startHour = parseInt(startHourStr, 10);
      
      if (startHour < currentHour) {
        return res.status(400).json({
          success: false,
          message: "You cannot schedule a lecture for a past hour today",
        });
      }
    }

    // Check teacher conflict
    const teacherConflict = await Lecture.findOne({
      teacherId: teacher._id,
      date: normalizedDate,
      timeSlot,
      _id: { $ne: lecture._id }
    });

    if (teacherConflict) {
      return res.status(409).json({
        success: false,
        message: `You already have a lecture scheduled at ${timeSlot} on this date`,
      });
    }

    // Check class conflict
    const classConflict = await Lecture.findOne({
      classId: lecture.classId,
      date: normalizedDate,
      timeSlot,
      _id: { $ne: lecture._id }
    });

    if (classConflict) {
      return res.status(409).json({
        success: false,
        message: `This class already has a lecture scheduled at ${timeSlot} on this date`,
      });
    }

    lecture.date = normalizedDate;
    lecture.timeSlot = timeSlot;
    
    await lecture.save();

    // If attendance exists for this lecture, update the date and time on attendance records too
    await Attendance.updateMany(
      { lecture: lecture._id, teacher: teacher._id },
      { $set: { date: normalizedDate } }
    );

    const populatedLecture = await Lecture.findById(lecture._id)
      .populate("subjectId", "name code")
      .populate("classId", "name className year semester division");

    res.status(200).json({
      success: true,
      message: "Lecture updated successfully",
      assignment: populatedLecture,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A scheduling conflict was detected.",
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Teacher deletes their own lecture assignment
// @route   DELETE /api/teacher/lectures/:id
// @access  Private/Teacher
exports.deleteMyLecture = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const lecture = await Lecture.findOne({
      _id: req.params.id,
      teacherId: teacher._id,
    });

    if (!lecture) {
      return res.status(404).json({
        success: false,
        message: "Lecture not found or you do not have permission to delete it",
      });
    }

    await Lecture.findByIdAndDelete(req.params.id);

    // Cascade delete any corresponding attendance records strictly tied to this lecture
    await Attendance.deleteMany({
      lecture: req.params.id,
      teacher: teacher._id,
    });

    res.status(200).json({
      success: true,
      message: "Lecture deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get classes for self-assignment (filtered by teacher's dept & course)
// @route   GET /api/teacher/classes
// @access  Private/Teacher
exports.getClasses = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    // Filter classes to only those matching this teacher's departments and courses
    const classes = await Class.find({
      isActive: { $ne: false },
      department: { $in: teacher.department },
      course: { $in: teacher.course },
    })
      .populate("department", "name code")
      .populate("course", "name code")
      .sort({ year: 1, semester: 1, name: 1 });

    res.status(200).json({ success: true, count: classes.length, classes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all subjects for a specific class (for self-assignment form)
// @route   GET /api/teacher/classes/:classId/subjects
// @access  Private/Teacher
exports.getSubjectsByClass = async (req, res) => {
  try {
    const cls = await Class.findById(req.params.classId).populate("course");
    if (!cls) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    // Return subjects that belong to the same course/department AND semester as the class
    const subjects = await Subject.find({
      course: cls.course._id,
      semester: cls.semester
    })
      .populate("department", "name code")
      .sort({ name: 1 });

    res.status(200).json({ success: true, count: subjects.length, subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get students for a lecture (with existing attendance status)
// @route   GET /api/teacher/lectures/:id/students
// @access  Private/Teacher
exports.getLectureStudents = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const lecture = await Lecture.findById(req.params.id)
      .populate("classId")
      .populate("subjectId", "name code");

    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    // Ensure this lecture belongs to the requesting teacher
    if (lecture.teacherId.toString() !== teacher._id.toString()) {
      return res.status(403).json({ success: false, message: "You are not authorized to access this lecture" });
    }

    // Fetch all students in the lecture's class
    const students = await Student.find({ class: lecture.classId._id })
      .populate("userId", "name email")
      .sort({ rollNumber: 1 });

    // Normalize lecture date
    const lectureDate = new Date(lecture.date);
    lectureDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (lectureDate > today) {
      return res.status(400).json({ success: false, message: "Cannot access attendance for future lectures" });
    }

    // Get existing attendance records for this lecture
    const attendanceRecords = await Attendance.find({
      lecture: lecture._id,
      teacher: teacher._id,
    });

    const attendanceMap = new Map();
    attendanceRecords.forEach((a) => attendanceMap.set(a.student.toString(), a));

    const studentsWithStatus = students.map((s) => {
      const record = attendanceMap.get(s._id.toString());
      return {
        _id: s._id,
        userId: s.userId,
        rollNumber: s.rollNumber,
        attendanceId: record?._id || null,
        status: record?.status || null,
        remarks: record?.remarks || "",
      };
    });

    res.status(200).json({
      success: true,
      lecture: {
        _id: lecture._id,
        subject: lecture.subjectId,
        class: lecture.classId,
        date: lecture.date,
        timeSlot: lecture.timeSlot,
      },
      students: studentsWithStatus,
      alreadyMarked: attendanceRecords.length > 0,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark/update attendance for a lecture
// @route   POST /api/teacher/lectures/:id/attendance
// @access  Private/Teacher
exports.markLectureAttendance = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const lecture = await Lecture.findById(req.params.id)
      .populate("classId")
      .populate("subjectId", "name code");

    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    // Ensure this lecture belongs to the requesting teacher
    if (lecture.teacherId.toString() !== teacher._id.toString()) {
      return res.status(403).json({ success: false, message: "You are not authorized to mark attendance for this lecture" });
    }

    const { attendance } = req.body; // Array of { studentId, status, remarks }

    if (!attendance || !Array.isArray(attendance) || attendance.length === 0) {
      return res.status(400).json({ success: false, message: "Attendance array is required" });
    }

    const lectureDate = new Date(lecture.date);
    lectureDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (lectureDate > today) {
      return res.status(400).json({ success: false, message: "Cannot mark attendance for future dates" });
    }

    // Vulnerability Fix: Verify all submitted students actually belong to the lecture's class
    const submittedStudentIds = attendance.map(a => a.studentId);
    const validStudentsCount = await Student.countDocuments({
      _id: { $in: submittedStudentIds },
      class: lecture.classId._id
    });

    if (validStudentsCount !== submittedStudentIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more students do not belong to this class",
      });
    }

    const results = [];

    for (const record of attendance) {
      // Find existing exactly by lecture to seamlessly handle multiple timeslots
      const existing = await Attendance.findOne({
        student: record.studentId,
        lecture: lecture._id,
      });

      if (existing) {
        existing.status = record.status;
        existing.remarks = record.remarks || "";
        existing.modifiedAt = new Date();
        await existing.save();
        results.push(existing);
      } else {
        const newRecord = await Attendance.create({
          student: record.studentId,
          subject: lecture.subjectId._id,
          class: lecture.classId._id,
          teacher: teacher._id,
          lecture: lecture._id,
          institute: req.institute,
          date: lectureDate,
          lectureNumber: 1,
          status: record.status,
          remarks: record.remarks || "",
        });
        results.push(newRecord);
      }
    }

    res.status(200).json({
      success: true,
      message: `Attendance marked for ${results.length} student(s)`,
      count: results.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get past/today lectures with attendance completion status
// @route   GET /api/teacher/attendance-lectures
// @access  Private/Teacher
exports.getPendingAttendanceLectures = async (req, res) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher profile not found" });
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    // All lectures for this teacher (past, today, future)
    const { skip, limit, page } = getPaginationParams(req.query);
    const total = await Lecture.countDocuments({ teacherId: teacher._id });
    const lectures = await Lecture.find({
      teacherId: teacher._id,
    })
      .populate("subjectId", "name code")
      .populate("classId", "name className year semester division")
      .sort({ date: -1, timeSlot: 1 })
      .skip(skip)
      .limit(limit);

    // For each lecture, count students and attendance records
    const enriched = await Promise.all(
      lectures.map(async (lecture) => {
        const lectureDate = new Date(lecture.date);
        lectureDate.setHours(0, 0, 0, 0);

        const isFuture = lectureDate > new Date().setHours(0, 0, 0, 0);

        let studentCount = 0;
        let attendanceCount = 0;
        let attendanceStatus = "";

        if (isFuture) {
          studentCount = 0; // Optimized: skip DB count for future
          attendanceStatus = "upcoming";
        } else {
          [studentCount, attendanceCount] = await Promise.all([
            Student.countDocuments({ class: lecture.classId._id }),
            Attendance.countDocuments({
              lecture: lecture._id,
              teacher: teacher._id,
            }),
          ]);

          if (attendanceCount === 0) attendanceStatus = "pending";
          else if (attendanceCount < studentCount) attendanceStatus = "partial";
          else attendanceStatus = "completed";
        }

        return {
          _id: lecture._id,
          subject: lecture.subjectId,
          class: lecture.classId,
          date: lecture.date,
          timeSlot: lecture.timeSlot,
          studentCount,
          markedCount: attendanceCount,
          attendanceStatus,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enriched.length,
      pagination: getPaginationMetadata(total, page, limit),
      lectures: enriched,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance stats of a specific student for subjects the teacher teaches
// @route   GET /api/teacher/students/:id/attendance
// @access  Private/Teacher
exports.getStudentAttendanceStats = async (req, res) => {
  console.log('GET /teacher/students/:id/attendance called with id:', req.params.id);
  console.log('Query params:', req.query);
  try {
    const { subjectId, month, year } = req.query;
    
    if (!isValidObjectId(req.params.id)) {
      console.log('Invalid student ID in teacher controller:', req.params.id);
      return res.status(400).json({ success: false, message: "Invalid Student ID" });
    }
    
    if (subjectId && subjectId !== 'all') {
      if (!isValidObjectId(subjectId)) {
        console.log('Invalid subject ID in teacher controller:', subjectId);
        return res.status(400).json({ success: false, message: "Invalid Subject ID" });
      }
    }

    const teacher = await Teacher.findOne({ userId: req.user.id });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found" });
    }

    const student = await Student.findOne({ _id: req.params.id, institute: req.institute });
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    // Find subjects the teacher teaches for this student's class
    const assignments = await TeacherAssignment.find({
      teacherId: teacher._id,
      classId: student.class,
      isActive: true,
      date: { $exists: false }
    }).populate("subjectId", "name code");

    if (assignments.length === 0) {
      // The teacher does not teach this student's class
      return res.status(403).json({
        success: false, 
        message: "You do not teach any subjects for this student's class",
      });
    }

    const allowedSubjectIdsStr = assignments.map(a => a.subjectId._id.toString());
    
    // Base query for attendance
    const query = { 
      student: student._id,
      subject: { $in: assignments.map(a => a.subjectId._id) }
    };
    
    // Apply subject filter if provided
    if (subjectId && subjectId !== 'all') {
      if (!allowedSubjectIdsStr.includes(subjectId)) {
        return res.status(403).json({ success: false, message: "You don't have access to this subject for this student" });
      }
      query.subject = subjectId;
    }
    
    // Apply month and year filter if provided
    if (month && year) {
      const startOfMonth = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endOfMonth = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    } else if (month) {
      const currentYear = new Date().getFullYear();
      const startOfMonth = new Date(currentYear, parseInt(month) - 1, 1);
      const endOfMonth = new Date(currentYear, parseInt(month), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const attendance = await Attendance.find(query).populate("subject", "name code");

    // We only need to provide filters for subjects the teacher actually teaches this class
    const availableSubjects = assignments.map(a => ({
      _id: a.subjectId._id,
      name: a.subjectId.name,
      code: a.subjectId.code
    }));

    // Fetch all attendance for this student ONLY in teacher's subjects to extract available months
    const allAttendance = await Attendance.find({ 
      student: student._id,
      subject: { $in: assignments.map(a => a.subjectId._id) }
    }).select("date");
    
    const availableMonthsMap = new Map();
    allAttendance.forEach(record => {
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

    // Make sure all assigned subjects have an entry in subjectStats even if NO attendance exists
    availableSubjects.forEach(sub => {
      if (!subjectStats[sub._id.toString()]) {
        subjectStats[sub._id.toString()] = {
          name: sub.name,
          code: sub.code,
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
        };
      }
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
