const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    employeeId: {
      type: String,
      required: true,
      trim: true,
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institute",
      required: true,
    },
    department: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
    }],
    course: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
    }],
    phone: {
      type: String,
      trim: true,
    },
    qualification: {
      type: String,
      trim: true,
    },
    specialization: {
      type: String,
      trim: true,
    },
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
      },
    ],
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Compound unique: same employeeId allowed across different institutes
teacherSchema.index({ employeeId: 1, institute: 1 }, { unique: true });

module.exports = mongoose.model("Teacher", teacherSchema);
