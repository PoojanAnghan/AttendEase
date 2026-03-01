const mongoose = require("mongoose");

const teacherAssignmentSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      required: true,
    },
    year: {
      type: Number,
      required: true,
    },
    semester: {
      type: Number,
      required: true,
    },
    academicYear: {
      type: String,
      default: function () {
        const date = new Date();
        const year = date.getFullYear();
        // Assuming academic year starts around June (month index 5)
        return date.getMonth() >= 5 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
      }
    },
    date: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
      // e.g. "09:00-10:00"
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate core assignment (same teacher+subject+class+year+semester+date+timeSlot)
teacherAssignmentSchema.index(
  { teacherId: 1, subjectId: 1, classId: 1, year: 1, semester: 1, date: 1, timeSlot: 1 },
  { unique: true }
);

// A teacher cannot have two lectures at the same date + time
teacherAssignmentSchema.index(
  { teacherId: 1, date: 1, timeSlot: 1 },
  { unique: true }
);

// A class cannot have two lectures at the same date + time
teacherAssignmentSchema.index(
  { classId: 1, date: 1, timeSlot: 1 },
  { unique: true }
);

module.exports = mongoose.model("TeacherAssignment", teacherAssignmentSchema);
