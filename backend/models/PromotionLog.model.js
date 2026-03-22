const mongoose = require("mongoose");

const promotionLogSchema = new mongoose.Schema(
    {
        timestamp: {
            type: Date,
            default: Date.now,
            required: true,
        },
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        institute: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Institute",
            required: true,
        },
        sourceFilters: {
            course: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Course",
            },
            department: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Department",
            },
            year: Number,
            semester: Number,
            division: String,
        },
        targetConfig: {
            year: Number,
            semester: Number,
            division: String,
            classId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Class",
            },
        },
        studentIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Student",
            },
        ],
        studentCount: {
            type: Number,
            required: true,
        },
        status: {
            type: String,
            enum: ["SUCCESS", "FAILED"],
            required: true,
        },
        errorMessage: {
            type: String,
        },
        rollNumberChanges: [
            {
                studentId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Student",
                },
                oldRollNumber: Number,
                newRollNumber: Number,
            },
        ],
        graduatedStudentIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Student",
            },
        ],
    },
    { timestamps: true }
);

module.exports = mongoose.model("PromotionLog", promotionLogSchema);
