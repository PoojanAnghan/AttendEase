/**
 * Seed Script: Add Multiple Institutes with Related Data
 *
 * Creates 2 new institutes (beyond the Default one) each with:
 *   - 1 Institute Owner
 *   - 1 Admin
 *   - 2 Departments
 *   - 2 Courses
 *   - 2 Classes
 *   - 2 Subjects
 *   - 2 Teachers
 *   - 4 Students
 *
 * Run: node seedMultiTenant.js
 */

const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const Institute = require("./models/Institute.model");
const User = require("./models/User.model");
const Department = require("./models/Department.model");
const Course = require("./models/Course.model");
const Class = require("./models/Class.model");
const Subject = require("./models/Subject.model");
const Student = require("./models/Student.model");
const Teacher = require("./models/Teacher.model");
const TeacherAssignment = require("./models/TeacherAssignment.model");
const Attendance = require("./models/Attendance.model");
const PromotionLog = require("./models/PromotionLog.model");
const Counter = require("./models/Counter.model");

// ─── Institute definitions ───────────────────────────────────
const INSTITUTES = [
    {
        name: "Greenfield University",
        code: "GFU",
        address: "123 Greenfield Ave, New Delhi",
        email: "info@greenfield.edu",
        phone: "011-12345678",
        owner: { name: "Ravi Sharma", email: "ravi@greenfield.edu", password: "owner123" },
        admin: { name: "Anita Mehta", email: "anita@greenfield.edu", password: "admin123" },
        departments: [
            { name: "Computer Science", code: "CS", description: "Department of Computer Science and Engineering" },
            { name: "Mathematics", code: "MATH", description: "Department of Mathematics and Statistics" },
        ],
        courses: [
            { name: "B.Tech Computer Science", code: "BTCS", deptIndex: 0, duration: 4, semesters: 8 },
            { name: "B.Sc Mathematics", code: "BSCM", deptIndex: 1, duration: 3, semesters: 6 },
        ],
        classes: [
            { courseIndex: 0, deptIndex: 0, year: 1, semester: 1, division: "A", academicYear: "2025-2026" },
            { courseIndex: 1, deptIndex: 1, year: 1, semester: 1, division: "A", academicYear: "2025-2026" },
        ],
        subjects: [
            { name: "Data Structures", code: "CS201", deptIndex: 0, courseIndex: 0, semester: 1, classIndices: [0], credits: 4 },
            { name: "Linear Algebra", code: "MATH101", deptIndex: 1, courseIndex: 1, semester: 1, classIndices: [1], credits: 3 },
        ],
        teachers: [
            { name: "Dr. Priya Gupta", email: "priya@greenfield.edu", password: "teacher123", employeeId: "GFU-T001", deptIndices: [0], courseIndices: [0], qualification: "Ph.D. in CS", specialization: "Algorithms" },
            { name: "Dr. Suresh Das", email: "suresh@greenfield.edu", password: "teacher123", employeeId: "GFU-T002", deptIndices: [1], courseIndices: [1], qualification: "Ph.D. in Mathematics", specialization: "Pure Mathematics" },
        ],
        students: [
            { name: "Arjun Singh", email: "arjun@greenfield.edu", password: "student123", rollNumber: 1001, classIndex: 0, deptIndex: 0, courseIndex: 0, year: 1, semester: 1, division: "A" },
            { name: "Meera Patel", email: "meera@greenfield.edu", password: "student123", rollNumber: 1002, classIndex: 0, deptIndex: 0, courseIndex: 0, year: 1, semester: 1, division: "A" },
            { name: "Karan Verma", email: "karan@greenfield.edu", password: "student123", rollNumber: 1003, classIndex: 1, deptIndex: 1, courseIndex: 1, year: 1, semester: 1, division: "A" },
            { name: "Neha Joshi", email: "neha@greenfield.edu", password: "student123", rollNumber: 1004, classIndex: 1, deptIndex: 1, courseIndex: 1, year: 1, semester: 1, division: "A" },
        ],
    },
    {
        name: "SDJIC Institute of Technology",
        code: "SDJIC",
        address: "456 Sunrise Road, Bangalore",
        email: "contact@sdjic.org",
        phone: "080-98765432",
        owner: { name: "Lakshmi Nair", email: "lakshmi@sdjic.org", password: "owner123" },
        admin: { name: "Vikram Reddy", email: "vikram@sdjic.org", password: "admin123" },
        departments: [
            { name: "Information Technology", code: "IT", description: "Department of Information Technology" },
            { name: "Electronics", code: "ECE", description: "Department of Electronics and Communication" },
        ],
        courses: [
            { name: "B.Tech IT", code: "BTIT", deptIndex: 0, duration: 4, semesters: 8 },
            { name: "B.Tech ECE", code: "BTECE", deptIndex: 1, duration: 4, semesters: 8 },
        ],
        classes: [
            { courseIndex: 0, deptIndex: 0, year: 2, semester: 3, division: "A", academicYear: "2025-2026" },
            { courseIndex: 1, deptIndex: 1, year: 1, semester: 2, division: "B", academicYear: "2025-2026" },
        ],
        subjects: [
            { name: "Database Management", code: "IT301", deptIndex: 0, courseIndex: 0, semester: 3, classIndices: [0], credits: 4 },
            { name: "Digital Circuits", code: "ECE102", deptIndex: 1, courseIndex: 1, semester: 2, classIndices: [1], credits: 3 },
        ],
        teachers: [
            { name: "Prof. Anil Kumar", email: "anil@sdjic.org", password: "teacher123", employeeId: "SDJIC-T001", deptIndices: [0], courseIndices: [0], qualification: "M.Tech", specialization: "Databases" },
            { name: "Dr. Divya Menon", email: "divya@sdjic.org", password: "teacher123", employeeId: "SDJIC-T002", deptIndices: [1], courseIndices: [1], qualification: "Ph.D. in ECE", specialization: "VLSI Design" },
        ],
        students: [
            { name: "Rohan Iyer", email: "rohan@sdjic.org", password: "student123", rollNumber: 2001, classIndex: 0, deptIndex: 0, courseIndex: 0, year: 2, semester: 3, division: "A" },
            { name: "Priya Shetty", email: "priya.s@sdjic.org", password: "student123", rollNumber: 2002, classIndex: 0, deptIndex: 0, courseIndex: 0, year: 2, semester: 3, division: "A" },
            { name: "Tanvi Rao", email: "tanvi@sdjic.org", password: "student123", rollNumber: 2003, classIndex: 1, deptIndex: 1, courseIndex: 1, year: 1, semester: 2, division: "B" },
            { name: "Amit Hegde", email: "amit@sdjic.org", password: "student123", rollNumber: 2004, classIndex: 1, deptIndex: 1, courseIndex: 1, year: 1, semester: 2, division: "B" },
        ],
    },
];
// ─── Index Fix Logic ──────────────────────────────────────────
async function fixIndexes() {
    try {
        const collections = [
            { name: "departments", fields: ["name", "code"] },
            { name: "courses", fields: ["code"] },
            { name: "subjects", fields: ["code"] },
            { name: "teacherassignments", fields: ["teacherId", "subjectId"] }
        ];

        for (const col of collections) {
            console.log(`  🔍 Checking collection: ${col.name}`);
            const collection = mongoose.connection.db.collection(col.name);
            const indexes = await collection.indexes();

            // Special handle for teacherassignments: it has 2 fields in its restrictive index
            const isAssignment = col.name === "teacherassignments";
            const fieldsCount = isAssignment ? 2 : 1;

            if (isAssignment) {
                // Drop ALL unique indexes for teacherassignments (except _id)
                // They will be recreated correctly by Mongoose
                for (const idx of indexes) {
                    if (idx.unique && idx.name !== "_id_") {
                        console.log(`  🗑️  Dropping unique index "${idx.name}" on ${col.name}`);
                        await collection.dropIndex(idx.name);
                    }
                }
            } else {
                // For others, check each field individually for a single-field unique index
                for (const field of col.fields) {
                    const globalIndex = indexes.find(idx =>
                        idx.unique &&
                        Object.keys(idx.key).length === 1 &&
                        idx.key[field] === 1
                    );

                    if (globalIndex) {
                        console.log(`  🗑️  Dropping global unique index "${globalIndex.name}" on ${col.name}.${field}`);
                        await collection.dropIndex(globalIndex.name);
                    }
                }
            }
        }
        console.log("  ✅ Global unique indexes fixed for multi-tenancy\n");
    } catch (err) {
        console.warn("  ⚠️  Warning while fixing indexes (might already be fixed):", err.message);
    }
}
// ─── Main ────────────────────────────────────────────────────
async function seed() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Connected to MongoDB\n");

        // Fix indexes before seeding
        console.log("🛠️  Ensuring correct indexes...");
        await fixIndexes();

        // ─── CLEAR DATA ───
        // We clear all institute-related data to ensure the seed is idempotent.
        // We do NOT clear the Super Admin user.
        console.log("🧹 Clearing existing data...");
        await Institute.deleteMany({});
        await User.deleteMany({ role: { $ne: "superadmin" } }); // Keep superadmins
        await Department.deleteMany({});
        await Course.deleteMany({});
        await Class.deleteMany({});
        await Subject.deleteMany({});
        await Student.deleteMany({});
        await Teacher.deleteMany({});
        await TeacherAssignment.deleteMany({});
        await Attendance.deleteMany({});
        await PromotionLog.deleteMany({});
        await Counter.deleteMany({});
        console.log("✅ Collections cleared\n");

        // 0. Create Super Admin
        const superAdminEmail = "superadmin@attendease.com";
        const existingSuperAdmin = await User.findOne({ email: superAdminEmail });
        if (!existingSuperAdmin) {
            await User.create({
                name: "Super Admin",
                email: superAdminEmail,
                password: "superadmin123",
                role: "superadmin",
            });
            console.log(`  ✅ Super Admin created: ${superAdminEmail}`);
        } else {
            console.log(`  ℹ️ Super Admin already exists: ${superAdminEmail}`);
        }

        for (const instDef of INSTITUTES) {
            console.log(`\n${"═".repeat(60)}`);
            console.log(`  🏫 Seeding: ${instDef.name} (${instDef.code})`);
            console.log(`${"═".repeat(60)}`);

            // 1. Create institute
            const institute = await Institute.create({
                name: instDef.name,
                code: instDef.code,
                address: instDef.address,
                email: instDef.email,
                phone: instDef.phone,
                isActive: true,
                subscription: { plan: "premium" },
            });
            console.log(`  ✅ Institute created: ${institute._id}`);

            // 2. Create owner
            const ownerUser = await User.create({
                name: instDef.owner.name,
                email: instDef.owner.email,
                password: instDef.owner.password,
                role: "institute_owner",
                institute: institute._id,
            });
            institute.createdBy = ownerUser._id;
            await institute.save();
            console.log(`  ✅ Owner: ${instDef.owner.email}`);

            // 3. Create admin
            await User.create({
                name: instDef.admin.name,
                email: instDef.admin.email,
                password: instDef.admin.password,
                role: "admin",
                institute: institute._id,
            });
            console.log(`  ✅ Admin: ${instDef.admin.email}`);

            // 4. Create departments
            const departments = [];
            for (const dept of instDef.departments) {
                const d = await Department.create({ ...dept, institute: institute._id });
                departments.push(d);
                console.log(`  ✅ Department: ${dept.name}`);
            }

            // 5. Create courses
            const courses = [];
            for (const c of instDef.courses) {
                const course = await Course.create({
                    name: c.name,
                    code: c.code,
                    department: departments[c.deptIndex]._id,
                    institute: institute._id,
                    duration: c.duration,
                    semesters: c.semesters,
                });
                courses.push(course);
                console.log(`  ✅ Course: ${c.name}`);
            }

            // 6. Create classes
            const classes = [];
            for (const cl of instDef.classes) {
                const course = courses[cl.courseIndex];
                const dept = departments[cl.deptIndex];
                const className = `${course.code}-Y${cl.year}-S${cl.semester}-${cl.division}-${cl.academicYear}`;
                const classData = await Class.create({
                    name: className,
                    department: dept._id,
                    course: course._id,
                    institute: institute._id,
                    year: cl.year,
                    semester: cl.semester,
                    division: cl.division,
                    academicYear: cl.academicYear,
                });
                classes.push(classData);
                console.log(`  ✅ Class: ${className}`);
            }

            // 7. Create subjects
            const subjects = [];
            for (const s of instDef.subjects) {
                const subj = await Subject.create({
                    name: s.name,
                    code: s.code,
                    department: departments[s.deptIndex]._id,
                    course: courses[s.courseIndex]._id,
                    semester: s.semester,
                    institute: institute._id,
                    credits: s.credits,
                    classes: s.classIndices.map((i) => classes[i]._id),
                });
                subjects.push(subj);
                console.log(`  ✅ Subject: ${s.name}`);
            }

            // 8. Create teachers
            const teachers = [];
            for (const t of instDef.teachers) {
                const teacherUser = await User.create({
                    name: t.name,
                    email: t.email,
                    password: t.password,
                    role: "teacher",
                    institute: institute._id,
                });
                const teacher = await Teacher.create({
                    userId: teacherUser._id,
                    employeeId: t.employeeId,
                    institute: institute._id,
                    department: t.deptIndices.map((i) => departments[i]._id),
                    course: t.courseIndices.map((i) => courses[i]._id),
                    qualification: t.qualification,
                    specialization: t.specialization,
                    subjects: [subjects[teachers.length]?._id].filter(Boolean),
                });
                teachers.push(teacher);
                console.log(`  ✅ Teacher: ${t.name} (${t.employeeId})`);
            }

            // 9. Create students
            for (const s of instDef.students) {
                const studentUser = await User.create({
                    name: s.name,
                    email: s.email,
                    password: s.password,
                    role: "student",
                    institute: institute._id,
                });
                await Student.create({
                    userId: studentUser._id,
                    rollNumber: s.rollNumber,
                    institute: institute._id,
                    class: classes[s.classIndex]._id,
                    department: departments[s.deptIndex]._id,
                    course: courses[s.courseIndex]._id,
                    year: s.year,
                    semester: s.semester,
                    division: s.division,
                });
                console.log(`  ✅ Student: ${s.name} (${s.rollNumber})`);
            }

            // 10. Create teacher assignments (1 per teacher)
            const assignments = [];
            for (let i = 0; i < teachers.length; i++) {
                const date = new Date();
                date.setDate(date.getDate() + i); // stagger days
                date.setHours(0, 0, 0, 0);

                const classIndex = Math.min(i, classes.length - 1);
                const assignment = await TeacherAssignment.create({
                    teacherId: teachers[i]._id,
                    subjectId: subjects[Math.min(i, subjects.length - 1)]._id,
                    classId: classes[classIndex]._id,
                    institute: institute._id,
                    year: classes[classIndex].year,
                    semester: classes[classIndex].semester,
                    academicYear: "2025-2026",
                    date,
                    timeSlot: "09:00-10:00",
                });
                assignments.push(assignment);
                console.log(`  ✅ Assignment: Teacher ${i + 1} → Subject ${i + 1}`);
            }

            // 11. Create a few attendance records
            for (let i = 0; i < Math.min(2, instDef.students.length); i++) {
                const studentDoc = await Student.findOne({ rollNumber: instDef.students[i].rollNumber });
                if (studentDoc && subjects[0] && teachers[0] && classes[0] && assignments[0]) {
                    await Attendance.create({
                        student: studentDoc._id,
                        subject: subjects[0]._id,
                        class: classes[0]._id,
                        teacher: teachers[0]._id,
                        lecture: assignments[0]._id,
                        institute: institute._id,
                        date: new Date(),
                        lectureNumber: 1,
                        status: i === 0 ? "present" : "absent",
                    });
                    console.log(`  ✅ Attendance: ${instDef.students[i].name} → ${i === 0 ? "present" : "absent"}`);
                }
            }

            console.log(`\n  🎉 ${instDef.name} fully seeded!\n`);
        }

        // ── Summary ──
        console.log("\n" + "═".repeat(60));
        console.log("  📊 SEED SUMMARY");
        console.log("═".repeat(60));
        const totalInstitutes = await Institute.countDocuments();
        const totalUsers = await User.countDocuments();
        const totalStudents = await Student.countDocuments();
        const totalTeachers = await Teacher.countDocuments();
        console.log(`  Institutes:  ${totalInstitutes}`);
        console.log(`  Users:       ${totalUsers}`);
        console.log(`  Students:    ${totalStudents}`);
        console.log(`  Teachers:    ${totalTeachers}`);

        console.log("\n  🔑 Login Credentials:");
        console.log("  ┌───────────────────────────────────────────────────────────────┐");
        console.log("  │ Role              │ Email                     │ Password      │");
        console.log("  ├───────────────────┼───────────────────────────┼───────────────┤");
        console.log("  │ Super Admin       │ superadmin@attendease.com │ superadmin123 │");
        for (const instDef of INSTITUTES) {
            console.log(`  │ Owner (${instDef.code.padEnd(3)})      │ ${instDef.owner.email.padEnd(25)} │ ${instDef.owner.password.padEnd(13)} │`);
            console.log(`  │ Admin (${instDef.code.padEnd(3)})      │ ${instDef.admin.email.padEnd(25)} │ ${instDef.admin.password.padEnd(13)} │`);
        }
        console.log("  └───────────────────────────────────────────────────────────────┘");

    } catch (error) {
        console.error("❌ Seed failed:", error);
    } finally {
        await mongoose.disconnect();
        console.log("\n✅ Disconnected from MongoDB");
    }
}

seed();
