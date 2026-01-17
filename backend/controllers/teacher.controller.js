const Attendance = require("../models/Attendance.model");
const Teacher = require("../models/Teacher.model");
const Student = require("../models/Student.model");
const Subject = require("../models/Subject.model");
const TeacherAssignment = require("../models/TeacherAssignment.model");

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
    const students = await Student.find({
      class: req.params.classId,
      isActive: true,
    })
      .populate("userId", "name email")
      .populate("class")
      .sort("rollNumber");

    res.status(200).json({
      success: true,
      count: students.length,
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

    const attendance = await Attendance.find({
      subject: subjectId,
      date: normalizedDate,
    })
      .populate("student")
      .populate({
        path: "student",
        populate: { path: "userId", select: "name email" },
      });

    res.status(200).json({
      success: true,
      count: attendance.length,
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
    const { startDate, endDate } = req.query;

    const query = { subject: subjectId };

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

    // Calculate statistics per student
    const studentStats = {};

    attendance.forEach((record) => {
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
      studentStats[studentId][record.status]++;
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
    const teacher = await Teacher.findOne({ userId: req.user.id }).populate(
      "userId",
      "name email role"
    );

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

    const attendance = await Attendance.find(query)
      .populate({
        path: "student",
        populate: { path: "userId", select: "name email" },
      })
      .populate("subject", "name")
      .populate("class", "name className")
      .sort({ date: -1, lectureNumber: -1 });

    res.status(200).json({
      success: true,
      count: attendance.length,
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

    const updatedTeacher = await Teacher.findById(teacher._id).populate(
      "userId",
      "name email role"
    );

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
