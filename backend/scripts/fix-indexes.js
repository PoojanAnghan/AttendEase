const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

// Load env
dotenv.config({ path: path.join(__dirname, "../.env") });

const fixIndexes = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/AttendEase");
    console.log("Connected to MongoDB...");

    const collections = [
      { name: "departments", fields: ["name", "code"] },
      { name: "courses", fields: ["code"] },
      { name: "subjects", fields: ["code"] }
    ];

    for (const col of collections) {
      console.log(`\nChecking collection: ${col.name}`);
      const collection = mongoose.connection.db.collection(col.name);
      const indexes = await collection.indexes();
      
      for (const field of col.fields) {
        // Find if there is a global unique index on just the field
        const globalIndex = indexes.find(idx => 
          idx.unique && 
          Object.keys(idx.key).length === 1 && 
          idx.key[field] === 1
        );

        if (globalIndex) {
          console.log(`Dropping global unique index "${globalIndex.name}" on ${col.name}.${field}`);
          await collection.dropIndex(globalIndex.name);
        } else {
          console.log(`No global unique index found for ${col.name}.${field}`);
        }
      }
    }

    console.log("\nIndex fix completed successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Error fixing indexes:", err);
    process.exit(1);
  }
};

fixIndexes();
