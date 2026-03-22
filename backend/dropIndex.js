const mongoose = require("mongoose");
const dotenv = require("dotenv");

// Load env vars
dotenv.config({ path: "./.env" });

const dropTargetIndex = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || "mongodb://localhost:27017/attendance";
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected to ${mongoURI}`);

    const db = mongoose.connection.db;
    
    // Check if the old index exists and drop it
    try {
      await db.collection("attendances").dropIndex("student_1_subject_1_date_1_lectureNumber_1");
      console.log("Successfully dropped index: student_1_subject_1_date_1_lectureNumber_1");
    } catch (err) {
      console.log("Index might not exist or already dropped:", err.message);
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error connecting to DB or dropping index:", error);
    process.exit(1);
  }
};

dropTargetIndex();
