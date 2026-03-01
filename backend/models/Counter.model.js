const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
    },
    institute: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Institute",
        required: true,
    },
    seq: {
        type: Number,
        default: 0
    }
});

// Compound unique: same counter id allowed across different institutes
counterSchema.index({ id: 1, institute: 1 }, { unique: true });

module.exports = mongoose.model("Counter", counterSchema);
