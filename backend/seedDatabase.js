const dotenv = require('dotenv');
dotenv.config();

const connectDB = require('./connection/connect');
const mongoose = require('mongoose');

const User = require('./models/User.model');
const Class = require('./models/Class.model');
const Subject = require('./models/Subject.model');
const Teacher = require('./models/Teacher.model');
const Student = require('./models/Student.model');

const ACADEMIC_YEAR = '2025-2026';

const courses = [
  {
    name: 'BCA - Bachelor of Computer Applications',
    short: 'bca',
    department: 'Computer Science',
    teacher: {
      name: 'BCA Teacher',
      email: 'bca.teacher@gmail.com',
    },
    subjects: [
      { name: 'Operating Systems', code: 'BCA601' },
      { name: 'DBMS', code: 'BCA602' },
    ],
  },
  {
    name: 'BBA - Bachelor of Business Administration',
    short: 'bba',
    department: 'Management',
    teacher: {
      name: 'BBA Teacher',
      email: 'bba.teacher@gmail.com',
    },
    subjects: [
      { name: 'Marketing Management', code: 'BBA601' },
      { name: 'HR Management', code: 'BBA602' },
    ],
  },
  {
    name: 'B.COM - Bachelor of Commerce',
    short: 'bcom',
    department: 'Commerce',
    teacher: {
      name: 'BCOM Teacher',
      email: 'bcom.teacher@gmail.com',
    },
    subjects: [
      { name: 'Financial Accounting', code: 'BCOM601' },
      { name: 'Business Economics', code: 'BCOM602' },
    ],
  },
];

const divisions = ['A', 'B'];

const seed = async () => {
  try {
    await connectDB();

    console.log('🧹 Clearing DB...');
    await Promise.all([
      User.deleteMany({}),
      Class.deleteMany({}),
      Subject.deleteMany({}),
      Teacher.deleteMany({}),
      Student.deleteMany({}),
    ]);

    // ---------------- ADMIN ----------------
    await User.create({
      name: 'Admin',
      email: 'admin@gmail.com',
      password: 'Password@admin',
      role: 'admin',
    });

    // ---------------- COURSES ----------------
    for (const course of courses) {
      console.log(`📘 Seeding ${course.name}`);

      // Teacher (per course)
      const teacherUser = await User.create({
        name: course.teacher.name,
        email: course.teacher.email,
        password: 'Password@teacher',
        role: 'teacher',
      });

      const teacher = await Teacher.create({
        userId: teacherUser._id,
        employeeId: `${course.short.toUpperCase()}-T01`,
        department: course.department,
        qualification: 'Masters',
        specialization: course.department,
        subjects: [],
        plainPassword: 'Password@teacher',
      });

      // Create course subjects once and keep references
      const createdSubjects = [];
      for (const sub of course.subjects) {
        const subject = await Subject.create({
          name: sub.name,
          code: sub.code,
          credits: 4,
          department: course.department,
          classes: [],
        });
        createdSubjects.push(subject);
        teacher.subjects.push(subject._id);
      }

      for (const division of divisions) {
        // Class (per division)
        const createdClass = await Class.create({
          name: course.name,
          department: course.department,
          year: 3,
          semester: 6,
          division,
          academicYear: ACADEMIC_YEAR,
        });

        // Link class to each subject (add class id to subject.classes)
        for (const subject of createdSubjects) {
          await Subject.updateOne({ _id: subject._id }, { $addToSet: { classes: createdClass._id } });
        }

        // Students (3 per division)
        for (let i = 1; i <= 3; i++) {
          const email = `${course.short}student${i}${division.toLowerCase()}@gmail.com`;

          const studentUser = await User.create({
            name: `${course.short.toUpperCase()} Student ${i}${division}`,
            email,
            password: `Password@${course.short}student${i}`,
            role: 'student',
          });

          await Student.create({
            userId: studentUser._id,
            rollNumber: `${course.short.toUpperCase()}-${division}-${i}`,
            class: createdClass._id,
            division,
            department: course.department,
            year: 3,
            semester: 6,
            plainPassword: `Password@${course.short}student${i}`,
          });
        }
      }

      await teacher.save();
    }

    console.log('✅ Seeding completed successfully (No Attendance)');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeder failed:', err);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seed();