const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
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
        institute: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Institute",
            required: true,
        },
        description: {
            type: String,
            trim: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

// Compound unique: same name/code allowed across different institutes
departmentSchema.index({ name: 1, institute: 1 }, { unique: true });
departmentSchema.index({ code: 1, institute: 1 }, { unique: true });

module.exports = mongoose.model("Department", departmentSchema);
