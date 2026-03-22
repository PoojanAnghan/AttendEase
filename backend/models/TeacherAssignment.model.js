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
        return date.getMonth() >= 5 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
      }
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Ensure a subject can only have ONE teacher assigned in a specific class
teacherAssignmentSchema.index(
  { subjectId: 1, classId: 1 },
  {
    unique: true,
    partialFilterExpression: { date: { $exists: false } }
  }
);

module.exports = mongoose.model("TeacherAssignment", teacherAssignmentSchema);
