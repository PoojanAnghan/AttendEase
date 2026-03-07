const mongoose = require("mongoose");
const Student = require("../models/Student.model");
const Class = require("../models/Class.model");
const Course = require("../models/Course.model");
const PromotionLog = require("../models/PromotionLog.model");
const { isValidObjectId } = require("../utils/validation");
const { getPaginationParams, getPaginationMetadata } = require("../utils/pagination");

// Helper: Validate batch homogeneity
const validateBatchHomogeneity = async (studentIds) => {
    const students = await Student.find({ _id: { $in: studentIds } })
        .populate("course", "code")
        .populate("department", "name");

    if (students.length === 0) {
        throw new Error("No students found with provided IDs");
    }

    const first = students[0];
    const reference = {
        course: first.course?._id.toString(),
        department: first.department?._id.toString(),
        year: first.year,
        semester: first.semester,
        division: first.division,
    };

    const mismatched = students.filter((s) => {
        return (
            s.course?._id.toString() !== reference.course ||
            s.department?._id.toString() !== reference.department ||
            s.year !== reference.year ||
            s.semester !== reference.semester ||
            s.division !== reference.division
        );
    });

    if (mismatched.length > 0) {
        const issues = mismatched.map((s) => ({
            rollNumber: s.rollNumber,
            course: s.course?.code,
            year: s.year,
            semester: s.semester,
            division: s.division,
        }));
        throw new Error(
            `Cannot promote mixed batch. Selected students belong to different attributes. Mismatched students: ${JSON.stringify(issues)}`
        );
    }

    return { students, reference };
};

// Helper: Generate new roll number for target class (plain sequential, gap-filling)
const generateNewRollNumber = async (courseId, year, semester, division, instituteId) => {
    // Find the target class
    const targetClass = await Class.findOne({
        course: courseId,
        year,
        semester,
        division,
        institute: instituteId,
    });

    if (!targetClass) {
        // If class doesn't exist yet, start at 1
        return "1";
    }

    // Fetch all existing roll numbers in the target class
    const existing = await Student.find(
        { class: targetClass._id, institute: instituteId },
        { rollNumber: 1 }
    ).lean();

    // Parse as integers, ignore non-numeric
    const usedNumbers = existing
        .map(s => parseInt(s.rollNumber, 10))
        .filter(n => !isNaN(n) && n > 0)
        .sort((a, b) => a - b);

    // Find the first gap starting from 1
    let nextNum = 1;
    for (const num of usedNumbers) {
        if (num === nextNum) {
            nextNum++;
        } else if (num > nextNum) {
            break;
        }
    }

    return String(nextNum);
};

// Helper: Check if student is graduating
const checkGraduation = async (courseId, targetSemester) => {
    const course = await Course.findById(courseId);
    if (!course) {
        throw new Error("Course not found");
    }

    return targetSemester > course.semesters;
};

// Helper: Find or create target class
const findOrCreateTargetClass = async (
    courseId,
    departmentId,
    year,
    semester,
    division,
    academicYear,
    instituteId
) => {
    let isNew = false;
    // Try to find existing class
    let targetClass = await Class.findOne({
        course: courseId,
        department: departmentId,
        year,
        semester,
        division,
        academicYear,
        isActive: true,
    });

    if (!targetClass) {
        // Create new class
        const course = await Course.findById(courseId);
        const className = `${course.code}-Y${year}-S${semester}-${division}-${academicYear}`;

        targetClass = await Class.create({
            name: className,
            course: courseId,
            department: departmentId,
            year,
            semester,
            division,
            academicYear,
            isActive: true,
            institute: instituteId,
        });

        isNew = true;
        console.log(`Created new class: ${className}`);
    }

    return { targetClass, isNew };
};

// @desc    Get students eligible for promotion
// @route   GET /api/admin/promotion/eligible
// @access  Private/Admin
exports.getEligibleStudents = async (req, res) => {
    try {
        const { course, department, year, semester, division } = req.query;

        if (!course || !year || !semester || !division) {
            return res.status(400).json({
                success: false,
                message: "Course, Year, Semester, and Division are required",
            });
        }

        const filter = {
            course,
            department,
            year: parseInt(year),
            semester: parseInt(semester),
            division,
            isActive: true,
            institute: req.institute,
        };

        const { skip, limit, page } = getPaginationParams(req.query);
        const total = await Student.countDocuments(filter);
        const students = await Student.find(filter)
            .populate("userId", "name email")
            .populate("course", "name code")
            .populate("department", "name")
            .populate("class", "name")
            .sort({ rollNumber: 1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            count: students.length,
            pagination: getPaginationMetadata(total, page, limit),
            students,
            filters: filter,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Preview promotion (dry-run)
// @route   POST /api/admin/promotion/preview
// @access  Private/Admin
exports.previewPromotion = async (req, res) => {
    try {
        const { studentIds, targetConfig } = req.body;

        if (!studentIds || studentIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Student IDs are required",
            });
        }

        if (!targetConfig || !targetConfig.year || !targetConfig.semester || !targetConfig.division) {
            return res.status(400).json({
                success: false,
                message: "Target configuration (year, semester, division) is required",
            });
        }

        // Validate batch homogeneity
        const { students, reference } = await validateBatchHomogeneity(studentIds);

        // Check graduation status
        const isGraduating = await checkGraduation(
            reference.course,
            targetConfig.semester
        );

        // Generate preview data
        const preview = [];
        const graduatingStudents = [];

        for (const student of students) {
            const newRollNumber = await generateNewRollNumber(
                student.course,
                targetConfig.year,
                targetConfig.semester,
                targetConfig.division,
                req.institute
            );

            const previewItem = {
                studentId: student._id,
                name: student.userId?.name,
                oldRollNumber: student.rollNumber,
                newRollNumber,
                oldYear: student.year,
                oldSemester: student.semester,
                newYear: targetConfig.year,
                newSemester: targetConfig.semester,
                willGraduate: isGraduating,
            };

            preview.push(previewItem);

            if (isGraduating) {
                graduatingStudents.push(student._id);
            }
        }

        res.status(200).json({
            success: true,
            preview,
            summary: {
                totalStudents: students.length,
                graduatingCount: graduatingStudents.length,
                promotingCount: students.length - graduatingStudents.length,
                targetYear: targetConfig.year,
                targetSemester: targetConfig.semester,
                targetDivision: targetConfig.division,
            },
        });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// @desc    Execute promotion
// @route   POST /api/admin/promotion/execute
// @access  Private/Admin
exports.executePromotion = async (req, res) => {
    // Transaction removed for standalone MongoDB support
    // const session = await mongoose.startSession();
    // session.startTransaction();

    try {
        const { studentIds, targetConfig, academicYear } = req.body;
        const adminId = req.user._id;

        if (!studentIds || studentIds.length === 0) {
            throw new Error("Student IDs are required");
        }

        if (!targetConfig || !targetConfig.year || !targetConfig.semester || !targetConfig.division) {
            throw new Error("Target configuration (year, semester, division) is required");
        }

        if (!academicYear) {
            throw new Error("Academic year is required");
        }

        // Validate batch homogeneity
        const { students, reference } = await validateBatchHomogeneity(studentIds);

        // Check graduation status
        const isGraduating = await checkGraduation(
            reference.course,
            targetConfig.semester
        );

        // Find or create target class
        const { targetClass, isNew: isNewTargetClass } = await findOrCreateTargetClass(
            reference.course,
            reference.department,
            targetConfig.year,
            targetConfig.semester,
            targetConfig.division,
            academicYear,
            req.institute
        );

        // Track changes for logging and potential rollback
        const rollNumberChanges = [];
        const graduatedStudentIds = [];
        const rollbackData = [];

        // Update each student
        try {
            for (const student of students) {
                const oldRollNumber = student.rollNumber;

                // Store original state for rollback
                rollbackData.push({
                    id: student._id,
                    year: student.year,
                    semester: student.semester,
                    division: student.division,
                    class: student.class,
                    rollNumber: student.rollNumber,
                    isActive: student.isActive,
                    lastSemesterUpdate: student.lastSemesterUpdate
                });

                // Generate new roll number
                const newRollNumber = await generateNewRollNumber(
                    student.course,
                    targetConfig.year,
                    targetConfig.semester,
                    targetConfig.division,
                    req.institute
                );

                // Update student
                student.year = targetConfig.year;
                student.semester = targetConfig.semester;
                student.division = targetConfig.division;
                student.class = targetClass._id;
                student.rollNumber = newRollNumber;
                student.lastSemesterUpdate = new Date();

                if (isGraduating) {
                    student.isActive = false;
                    graduatedStudentIds.push(student._id);
                }

                await student.save();

                rollNumberChanges.push({
                    studentId: student._id,
                    oldRollNumber,
                    newRollNumber,
                });
            }
        } catch (error) {
            console.error("Promotion failed, attempting rollback...", error);
            for (const old of rollbackData) {
                try {
                    await Student.findByIdAndUpdate(old.id, {
                        year: old.year,
                        semester: old.semester,
                        division: old.division,
                        class: old.class,
                        rollNumber: old.rollNumber,
                        isActive: old.isActive,
                        lastSemesterUpdate: old.lastSemesterUpdate
                    });
                } catch (rollbackError) {
                    console.error(`Rollback failed for student ${old.id}:`, rollbackError);
                }
            }

            // Cleanup ghost target class if it was newly created
            if (isNewTargetClass) {
                try {
                    await Class.findByIdAndDelete(targetClass._id);
                    console.log(`Rollback: Deleted newly created ghost class ${targetClass.name}`);
                } catch (classRollbackError) {
                    console.error("Rollback failed for ghost target class:", classRollbackError);
                }
            }

            throw error; // Re-throw to be caught by the outer catch block
        }

        // Create promotion log
        const promotionLog = await PromotionLog.create(
            { // Changed from array to object
                timestamp: new Date(),
                adminId,
                institute: req.institute,
                sourceFilters: {
                    course: reference.course,
                    department: reference.department,
                    year: reference.year,
                    semester: reference.semester,
                    division: reference.division,
                },
                targetConfig: {
                    year: targetConfig.year,
                    semester: targetConfig.semester,
                    division: targetConfig.division,
                    classId: targetClass._id,
                },
                studentIds,
                studentCount: students.length,
                status: "SUCCESS",
                rollNumberChanges,
                graduatedStudentIds,
            }
            // Removed session
        );

        // await session.commitTransaction();
        // session.endSession();

        // Deactivate source class
        // Find class matching source filters (Course, Department, Year, Semester, Division)
        // We assume there's one active class for this specific batch which is now being promoted.
        if (reference.course && reference.department && reference.year && reference.semester && reference.division) {
            await Class.updateMany(
                {
                    course: reference.course,
                    department: reference.department,
                    year: reference.year,
                    semester: reference.semester,
                    division: reference.division,
                    isActive: true
                },
                { isActive: false }
            );
            console.log(`Deactivated source class for Year ${reference.year} Sem ${reference.semester} Div ${reference.division}`);
        }

        res.status(200).json({
            success: true,
            message: `Successfully promoted ${students.length} students`,
            promotionLogId: promotionLog._id, // Changed from promotionLog[0]._id
            summary: {
                totalStudents: students.length,
                graduatedCount: graduatedStudentIds.length,
                promotedCount: students.length - graduatedStudentIds.length,
                targetClass: targetClass.name,
            },
        });
    } catch (error) {
        // await session.abortTransaction();
        // session.endSession();

        // Log failed promotion
        try {
            await PromotionLog.create({
                timestamp: new Date(),
                adminId: req.user?._id,
                sourceFilters: req.body.sourceFilters || {},
                targetConfig: req.body.targetConfig || {},
                studentIds: req.body.studentIds || [],
                studentCount: req.body.studentIds?.length || 0,
                status: "FAILED",
                errorMessage: error.message,
            });
        } catch (logError) {
            console.error("Failed to log promotion error:", logError);
        }

        res.status(400).json({ success: false, message: error.message });
    }
};

// @desc    Get promotion history
// @route   GET /api/admin/promotion/history
// @access  Private/Admin
exports.getPromotionHistory = async (req, res) => {
    try {
        const { status, startDate, endDate } = req.query;

        const filter = { institute: req.institute };
        if (status) filter.status = status;
        if (startDate || endDate) {
            filter.timestamp = {};
            if (startDate) filter.timestamp.$gte = new Date(startDate);
            if (endDate) filter.timestamp.$lte = new Date(endDate);
        }

        const { skip, limit, page } = getPaginationParams(req.query);
        const totalCount = await PromotionLog.countDocuments(filter);
        const logs = await PromotionLog.find(filter)
            .populate("adminId", "name email")
            .populate("sourceFilters.course", "name code")
            .populate("sourceFilters.department", "name")
            .populate("targetConfig.classId", "name")
            .sort({ timestamp: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            count: logs.length,
            pagination: getPaginationMetadata(totalCount, page, limit),
            logs,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get promotion log details
// @route   GET /api/admin/promotion/history/:id
// @access  Private/Admin
exports.getPromotionLogDetails = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid Log ID" });
        }
        const log = await PromotionLog.findById(req.params.id)
            .populate("adminId", "name email")
            .populate("sourceFilters.course", "name code")
            .populate("sourceFilters.department", "name")
            .populate("targetConfig.classId", "name")
            .populate("studentIds", "rollNumber userId")
            .populate({
                path: "studentIds",
                populate: { path: "userId", select: "name email" },
            });

        if (!log) {
            return res.status(404).json({
                success: false,
                message: "Promotion log not found",
            });
        }

        res.status(200).json({
            success: true,
            log,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
