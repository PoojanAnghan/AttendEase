const Attendance = require("../models/Attendance.model");
const Student = require("../models/Student.model");
const TeacherAssignment = require("../models/TeacherAssignment.model");
const Lecture = require("../models/Lecture.model");
const Subject = require("../models/Subject.model");
const { isValidObjectId } = require("../utils/validation");
const { getPaginationParams, getPaginationMetadata } = require("../utils/pagination");

// @desc    Get all lectures for student's class with attendance status
// @route   GET /api/student/lectures
// @access  Private/Student
exports.getMyLectures = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });
    if (!student) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    if (!student.class) {
      return res.status(200).json({
        success: true,
        count: 0,
        lectures: [],
        message: "You are not assigned to a class yet. No lectures available.",
      });
    }

    // All scheduled lectures for this student's class from the Lecture model
    const { skip, limit, page } = getPaginationParams(req.query);
    const query = { classId: student.class };
    
    const totalCount = await Lecture.countDocuments(query);
    const lectures = await Lecture.find(query)
      .populate("subjectId", "name code")
      .populate({ path: "teacherId", populate: { path: "userId", select: "name" } })
      .populate("classId", "name className year semester division")
      .sort({ date: 1, timeSlot: 1 })
      .skip(skip)
      .limit(limit);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendanceRecords = await Attendance.find({ student: student._id });
    const attendanceMap = new Map();
    attendanceRecords.forEach((a) => {
      // Support new lecture-based architecture, fallback to legacy
      if (a.lecture) {
        attendanceMap.set(a.lecture.toString(), a.status);
      } else {
        const key = `${a.subject}_${new Date(a.date).toDateString()}`;
        attendanceMap.set(key, a.status);
      }
    });

    const lecturesWithStatus = lectures.map((lecture) => {
      const lectureDate = new Date(lecture.date);
      lectureDate.setHours(0, 0, 0, 0);

      let status;
      if (lectureDate > today) {
        status = "upcoming";
      } else {
        const newKey = lecture._id.toString();
        const oldKey = `${lecture.subjectId?._id}_${lectureDate.toDateString()}`;
        status = attendanceMap.get(newKey) || attendanceMap.get(oldKey) || "not_marked";
      }

      return {
        _id: lecture._id,
        subject: lecture.subjectId,
        class: lecture.classId,
        teacher: lecture.teacherId,
        date: lecture.date,
        timeSlot: lecture.timeSlot,
        year: lecture.year,
        semester: lecture.semester,
        status,
      };
    });

    res.status(200).json({
      success: true,
      count: lecturesWithStatus.length,
      pagination: getPaginationMetadata(totalCount, page, limit),
      lectures: lecturesWithStatus,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get student's own attendance
// @route   GET /api/student/attendance
// @access  Private/Student
exports.getMyAttendance = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student profile not found" });
    }

    const query = { student: student._id };
    
    // Filter by subject if provided
    if (req.query.subject && req.query.subject !== 'all') {
      if (isValidObjectId(req.query.subject)) {
        query.subject = req.query.subject;
      }
    }

    // Filter by month and year if provided
    if (req.query.month && req.query.year) {
      const month = parseInt(req.query.month);
      const year = parseInt(req.query.year);
      if (!isNaN(month) && !isNaN(year)) {
        const startOfMonth = new Date(year, month - 1, 1);
        const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
        query.date = { $gte: startOfMonth, $lte: endOfMonth };
      }
    }

    const { skip, limit, page } = getPaginationParams(req.query);
    const total = await Attendance.countDocuments(query);
    const attendance = await Attendance.find(query)
      .populate("subject", "name code")
      .populate("class", "name className")
      .sort("-date")
      .skip(skip)
      .limit(limit);

    // Fetch all subjects assigned to student's class
    let subjects = [];
    if (student.class) {
      subjects = await Subject.find({ 
        classes: student.class,
        institute: student.institute,
        isActive: true
      }).select("name code");
    }

    res.status(200).json({
      success: true,
      count: attendance.length,
      pagination: getPaginationMetadata(total, page, limit),
      attendance,
      subjects
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance by subject
// @route   GET /api/student/attendance/subject/:subjectId
// @access  Private/Student
exports.getAttendanceBySubject = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student profile not found" });
    }

    if (!isValidObjectId(req.params.subjectId)) {
      return res.status(400).json({ success: false, message: "Invalid Subject ID" });
    }
    const query = {
      student: student._id,
      subject: req.params.subjectId,
    };
    const { skip, limit, page } = getPaginationParams(req.query);
    const totalCount = await Attendance.countDocuments(query);
    const attendance = await Attendance.find(query)
      .populate("subject")
      .sort("-date")
      .skip(skip)
      .limit(limit);

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      count: attendance.length,
      pagination: getPaginationMetadata(totalCount, page, limit),
      attendance,
      statistics: {
        total,
        present,
        absent,
        late,
        percentage,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get monthly attendance summary
// @route   GET /api/student/attendance/monthly/:year/:month
// @access  Private/Student
exports.getMonthlyAttendance = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student profile not found" });
    }

    const { year, month } = req.params;
    if (!isValidObjectId(student._id)) { // Just being safe
      return res.status(400).json({ success: false, message: "Invalid Student ID" });
    }
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const query = {
      student: student._id,
      date: { $gte: startDate, $lte: endDate },
    };
    const { skip, limit, page } = getPaginationParams(req.query);
    const totalCount = await Attendance.countDocuments(query);
    const attendance = await Attendance.find(query)
      .populate("subject")
      .sort("date")
      .skip(skip)
      .limit(limit);

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      month: `${month}/${year}`,
      count: attendance.length,
      pagination: getPaginationMetadata(totalCount, page, limit),
      attendance,
      statistics: {
        total,
        present,
        absent,
        late,
        percentage,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get overall attendance percentage
// @route   GET /api/student/attendance/stats
// @access  Private/Student
exports.getAttendanceStats = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student profile not found" });
    }

    const attendance = await Attendance.find({ student: student._id });

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const excused = attendance.filter((a) => a.status === "excused").length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    // Subject-wise statistics
    const subjectStats = {};
    attendance.forEach((record) => {
      const subjectId = record.subject.toString();
      if (!subjectStats[subjectId]) {
        subjectStats[subjectId] = {
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
        };
      }
      subjectStats[subjectId].total++;
      subjectStats[subjectId][record.status]++;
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
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get student's profile
// @route   GET /api/student/profile
// @access  Private/Student
exports.getMyProfile = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user.id })
      .populate("userId", "name email role phone")
      .populate("institute", "name")
      .populate("department", "name")
      .populate("class", "name className year semester division academicYear");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update student's profile
// @route   PUT /api/student/profile
// @access  Private/Student
exports.updateMyProfile = async (req, res) => {
  try {
    const { name, phone, parentPhone } = req.body;

    const student = await Student.findOne({ userId: req.user.id });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    // Update student fields
    if (parentPhone !== undefined) student.parentContact = parentPhone;

    await student.save();

    // Update user name or phone if provided
    if (name || phone !== undefined) {
      const User = require("../models/User.model");
      const updateData = {};
      if (name) updateData.name = name;
      if (phone !== undefined) updateData.phone = phone;
      await User.findByIdAndUpdate(req.user.id, updateData);
    }

    const updatedStudent = await Student.findById(student._id)
      .populate("userId", "name email role phone")
      .populate("department", "name")
      .populate("class", "name className year semester division academicYear");

    res.status(200).json({
      success: true,
      student: updatedStudent,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
