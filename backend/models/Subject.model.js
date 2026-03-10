const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      required: true,
    },
    classes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Class",
      },
    ],
    credits: {
      type: Number,
      default: 3,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    semester: {
      type: Number,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Compound unique: same code allowed across different institutes
// Updated to include course and semester for better specificity if needed, 
// though code usually stays unique per institute. 
// Adding course and semester ensures we can have same code in different courses/semesters if ever required.
subjectSchema.index({ code: 1, course: 1, semester: 1, institute: 1 }, { unique: true });

module.exports = mongoose.model("Subject", subjectSchema);
