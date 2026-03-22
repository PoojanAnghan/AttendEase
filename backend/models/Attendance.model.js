const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: true,
    },
    lecture: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TeacherAssignment",
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    lectureNumber: {
      type: Number,
      required: true,
      min: 1, 
      default: 1,
    },
    status: {
      type: String,
      enum: ["present", "absent"],
      required: true,
    },
    remarks: {
      type: String,
      trim: true,
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
    modifiedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate attendance for same student and lecture
attendanceSchema.index(
  { student: 1, lecture: 1 },
  { unique: true }
);

module.exports = mongoose.model("Attendance", attendanceSchema);
