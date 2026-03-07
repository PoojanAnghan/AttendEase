const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/../.env' });

const dropIndex = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;
        const studentsCollection = db.collection('students');

        const indexes = await studentsCollection.indexes();
        const hasRollNumberIndex = indexes.some(index => index.name === 'rollNumber_1');

        if (hasRollNumberIndex) {
            console.log('Found legacy rollNumber_1 index. Dropping it...');
            await studentsCollection.dropIndex('rollNumber_1');
            console.log('Index rollNumber_1 dropped successfully.');
        } else {
            console.log('Legacy rollNumber_1 index not found. No action needed.');
        }

    } catch (error) {
        console.error('Error dropping index:', error);
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log('Disconnected from MongoDB');
        }
    }
};

dropIndex();
