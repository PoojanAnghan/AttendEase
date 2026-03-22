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
            required: [true, "Please provide an institute phone number"],
            match: [
                /^[\d\+\-\(\)\s]{10,15}$/,
                "Please provide a valid 10-15 digit phone number"
            ],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "Please provide an institute email address"],
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                "Please provide a valid email address"
            ],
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
