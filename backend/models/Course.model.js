const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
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
            uppercase: true,
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            required: true,
        },
        institute: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Institute",
            required: true,
        },
        description: {
            type: String,
            trim: true,
        },
        duration: {
            type: Number, // in years
            required: true,
            default: 3,
        },
        semesters: {
            type: Number,
            required: true,
            default: 6,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

// Compound unique: same code allowed across different institutes
courseSchema.index({ code: 1, institute: 1 }, { unique: true });

module.exports = mongoose.model("Course", courseSchema);
