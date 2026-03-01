const mongoose = require("mongoose");

const instituteSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Please provide an institute name"],
            trim: true,
        },
        code: {
            type: String,
            required: [true, "Please provide an institute code"],
            unique: true,
            uppercase: true,
            trim: true,
        },
        address: {
            type: String,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
        },
        email: {
            type: String,
            lowercase: true,
            trim: true,
        },
        logo: {
            type: String,
            trim: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        subscription: {
            plan: {
                type: String,
                enum: ["free", "basic", "premium"],
                default: "free",
            },
            expiresAt: {
                type: Date,
            },
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Institute", instituteSchema);
