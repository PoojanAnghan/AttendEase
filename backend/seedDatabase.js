const dotenv = require('dotenv');
dotenv.config();

const connectDB = require('./connection/connect');
const mongoose = require('mongoose');

const User = require('./models/User.model');
const Class = require('./models/Class.model');
const Subject = require('./models/Subject.model');
const Teacher = require('./models/Teacher.model');
const Student = require('./models/Student.model');
const Department = require('./models/Department.model');
const Course = require('./models/Course.model');

const ACADEMIC_YEAR = '2025-2026';

const courses = [
  {
    name: 'Bachelor of Computer Applications',
    code: 'BCA',
    department: 'Computer Science',
    duration: 3,
    semesters: 6,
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
    name: 'Bachelor of Business Administration',
    code: 'BBA',
    department: 'Management',
    duration: 3,
    semesters: 6,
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
    name: 'Bachelor of Commerce',
    code: 'BCOM',
    department: 'Commerce',
    duration: 3,
    semesters: 6,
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
      Department.deleteMany({}),
      Course.deleteMany({}),
    ]);

    // ---------------- DEPARTMENTS ----------------
    console.log('📂 Creating Departments...');
    const departmentMap = {};

    for (const deptName of [...new Set(courses.map(c => c.department))]) {
      const dept = await Department.create({
        name: deptName,
        code: deptName.toUpperCase().replace(/\s+/g, '_'),
        description: `${deptName} Department`,
        isActive: true,
      });
      departmentMap[deptName] = dept._id;
    }

    // ---------------- COURSES ----------------
    console.log('📚 Creating Courses...');
    const courseMap = {};

    for (const courseData of courses) {
      const course = await Course.create({
        name: courseData.name,
        code: courseData.code,
        department: departmentMap[courseData.department],
        description: `${courseData.name} Program`,
        duration: courseData.duration,
        semesters: courseData.semesters,
        isActive: true,
      });

      courseMap[courseData.code] = course._id;
    }

    // ---------------- ADMIN ----------------
    await User.create({
      name: 'Admin',
      email: 'admin@gmail.com',
      password: 'Password@admin',
      role: 'admin',
    });

    // ---------------- MAIN SEED ----------------
    for (const course of courses) {
      console.log(`📘 Seeding ${course.name}`);

      const courseId = courseMap[course.code];

      // Teacher
      const teacherUser = await User.create({
        name: course.teacher.name,
        email: course.teacher.email,
        password: 'Password@teacher',
        role: 'teacher',
      });

      const teacher = await Teacher.create({
        userId: teacherUser._id,
        employeeId: `${course.code}-T01`,
        department: departmentMap[course.department],
        qualification: 'Masters',
        specialization: course.department,
        subjects: [],
        plainPassword: 'Password@teacher',
      });

      // Subjects
      const createdSubjects = [];
      for (const sub of course.subjects) {
        const subject = await Subject.create({
          name: sub.name,
          code: sub.code,
          credits: 4,
          department: departmentMap[course.department],
          course: courseId, // ✅ REQUIRED FIELD FIX
          classes: [],
        });

        createdSubjects.push(subject);
        teacher.subjects.push(subject._id);
      }

      // Classes & Students
      for (const division of divisions) {
        const createdClass = await Class.create({
          name: course.name,
          department: departmentMap[course.department],
          course: courseId,
          year: 3,
          semester: 6,
          division,
          academicYear: ACADEMIC_YEAR,
        });

        for (const subject of createdSubjects) {
          await Subject.updateOne(
            { _id: subject._id },
            { $addToSet: { classes: createdClass._id } }
          );
        }

        for (let i = 1; i <= 3; i++) {
          const email = `${course.code.toLowerCase()}student${i}${division.toLowerCase()}@gmail.com`;

          const studentUser = await User.create({
            name: `${course.code} Student ${i}${division}`,
            email,
            password: `Password@${course.code.toLowerCase()}student${i}`,
            role: 'student',
          });

          await Student.create({
            userId: studentUser._id,
            rollNumber: `${course.code}-${division}-${i}`,
            class: createdClass._id,
            division,
            department: departmentMap[course.department],
            course: courseId,
            year: 3,
            semester: 6,
            plainPassword: `Password@${course.code.toLowerCase()}student${i}`,
          });
        }
      }

      await teacher.save();
    }

    console.log('✅ Seeding completed successfully');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeder failed:', err);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seed();