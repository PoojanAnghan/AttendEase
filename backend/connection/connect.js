const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB Connected Successfully");

    // Permanent global fix for legacy unique index causing duplicate key on edits
    const db = mongoose.connection.db;
    try {
      const studentsCollection = db.collection('students');
      const indexes = await studentsCollection.indexes();
      const hasRollNumberIndex = indexes.some(index => index.name === 'rollNumber_1');
      if (hasRollNumberIndex) {
        await studentsCollection.dropIndex('rollNumber_1');
        console.log("🧹 Dropped legacy rollNumber_1 index automatically.");
      }
    } catch (e) {
      console.log("Note: Could not check/drop old student indexes, skipping.");
    }
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  }
};

module.exports = connectDB;
