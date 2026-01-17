const Attendance = require("../models/Attendance.model");
const Student = require("../models/Student.model");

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

    const attendance = await Attendance.find({ student: student._id })
      .populate("subject")
      .populate("class")
      .sort("-date");

    res.status(200).json({
      success: true,
      count: attendance.length,
      attendance,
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

    const attendance = await Attendance.find({
      student: student._id,
      subject: req.params.subjectId,
    })
      .populate("subject")
      .sort("-date");

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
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
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const attendance = await Attendance.find({
      student: student._id,
      date: { $gte: startDate, $lte: endDate },
    })
      .populate("subject")
      .sort("date");

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      month: `${month}/${year}`,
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
      .populate("userId", "name email role")
      .populate("className");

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
    if (phone !== undefined) student.phone = phone;
    if (parentPhone !== undefined) student.parentPhone = parentPhone;

    await student.save();

    // Update user name if provided
    if (name) {
      const User = require("../models/User.model");
      await User.findByIdAndUpdate(req.user.id, { name });
    }

    const updatedStudent = await Student.findById(student._id)
      .populate("userId", "name email role")
      .populate("className");

    res.status(200).json({
      success: true,
      student: updatedStudent,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
