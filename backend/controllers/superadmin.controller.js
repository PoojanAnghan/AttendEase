const User = require("../models/User.model");
const Institute = require("../models/Institute.model");
const Student = require("../models/Student.model");
const Teacher = require("../models/Teacher.model");
const Department = require("../models/Department.model");
const Course = require("../models/Course.model");
const Class = require("../models/Class.model");
const Attendance = require("../models/Attendance.model");
const Subject = require("../models/Subject.model");
const TeacherAssignment = require("../models/TeacherAssignment.model");
const PromotionLog = require("../models/PromotionLog.model");
const Counter = require("../models/Counter.model");
const { getPaginationParams, getPaginationMetadata } = require("../utils/pagination");

// @desc    Get dashboard stats (all institutes)
// @route   GET /api/superadmin/dashboard
// @access  Private/SuperAdmin
exports.getDashboardStats = async (req, res) => {
    try {
        const totalInstitutes = await Institute.countDocuments();
        const activeInstitutes = await Institute.countDocuments({ isActive: true });
        const totalUsers = await User.countDocuments({ role: { $ne: "superadmin" } });
        const totalStudents = await Student.countDocuments();
        const totalTeachers = await Teacher.countDocuments();

        res.status(200).json({
            success: true,
            stats: {
                totalInstitutes,
                activeInstitutes,
                totalUsers,
                totalStudents,
                totalTeachers,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create institute
// @route   POST /api/superadmin/institutes
// @access  Private/SuperAdmin
exports.createInstitute = async (req, res) => {
    try {
        const { name, code, address, phone, email, logo, subscription, owner } = req.body;

        if (!name || !code) {
            return res.status(400).json({
                success: false,
                message: "Name and Code are required",
            });
        }

        // Validate code has no whitespaces
        if (/\s/.test(code)) {
            return res.status(400).json({
                success: false,
                message: "Institute Code cannot contain whitespaces",
            });
        }

        if (!email || !phone) {
            return res.status(400).json({
                success: false,
                message: "Email and Phone are required",
            });
        }

        const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }

        const phoneRegex = /^\d{10}$/;
        if (!phoneRegex.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid 10 digit phone number",
            });
        }

        // Validate owner pre-emptively if provided
        if (owner) {
            if (!owner.name || !owner.email) {
                return res.status(400).json({
                    success: false,
                    message: "Owner Name and Email are required",
                });
            }
            const existingUser = await User.findOne({ email: owner.email });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "User with this owner email already exists",
                });
            }
        }

        const institute = await Institute.create({
            name,
            code: code.toUpperCase(),
            address,
            phone,
            email,
            logo,
            subscription,
            createdBy: req.user._id,
        });

        // Create owner if provided
        if (owner) {
            const finalPassword = owner.password || "owner123";
            await User.create({
                name: owner.name,
                email: owner.email,
                password: finalPassword,
                phone: owner.phone,
                role: "institute_owner",
                institute: institute._id,
            });
        }

        res.status(201).json({
            success: true,
            institute,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Institute code already exists",
            });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all institutes
// @route   GET /api/superadmin/institutes
// @access  Private/SuperAdmin
exports.getAllInstitutes = async (req, res) => {
    try {
        const { search, status } = req.query;
        let query = {};

        if (search) {
            query = {
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { code: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } }
                ]
            };
        }

        if (status === 'Active') {
            query.isActive = true;
        } else if (status === 'Inactive') {
            query.isActive = false;
        }

        const { skip, limit, page } = getPaginationParams(req.query);
        const total = await Institute.countDocuments(query);
        const institutes = await Institute.find(query)
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        // Get counts for each institute
        const institutesWithCounts = await Promise.all(
            institutes.map(async (inst) => {
                const userCount = await User.countDocuments({ institute: inst._id, role: { $ne: "superadmin" } });
                const studentCount = await Student.countDocuments({ institute: inst._id });
                const teacherCount = await Teacher.countDocuments({ institute: inst._id });
                return {
                    ...inst.toObject(),
                    userCount,
                    studentCount,
                    teacherCount,
                };
            })
        );

        res.status(200).json({
            success: true,
            count: institutes.length,
            pagination: getPaginationMetadata(total, page, limit),
            institutes: institutesWithCounts,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get institute by ID
// @route   GET /api/superadmin/institutes/:id
// @access  Private/SuperAdmin
exports.getInstituteById = async (req, res) => {
    try {
        const institute = await Institute.findById(req.params.id)
            .populate("createdBy", "name email");

        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        // Get counts
        const userCount = await User.countDocuments({ institute: institute._id, role: { $ne: "superadmin" } });
        const studentCount = await Student.countDocuments({ institute: institute._id });
        const teacherCount = await Teacher.countDocuments({ institute: institute._id });
        const departmentCount = await Department.countDocuments({ institute: institute._id });
        const courseCount = await Course.countDocuments({ institute: institute._id });

        res.status(200).json({
            success: true,
            institute: {
                ...institute.toObject(),
                userCount,
                studentCount,
                teacherCount,
                departmentCount,
                courseCount,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update institute
// @route   PUT /api/superadmin/institutes/:id
// @access  Private/SuperAdmin
exports.updateInstitute = async (req, res) => {
    try {
        const { name, code, email, phone } = req.body;

        if (email) {
            const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address",
                });
            }
        }

        if (phone) {
            const phoneRegex = /^\d{10}$/;
            if (!phoneRegex.test(phone)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid 10 digit phone number",
                });
            }
        }

        const institute = await Institute.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        res.status(200).json({
            success: true,
            institute,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Institute code already exists",
            });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Deactivate institute
// @route   DELETE /api/superadmin/institutes/:id
// @access  Private/SuperAdmin
exports.deactivateInstitute = async (req, res) => {
    try {
        const institute = await Institute.findByIdAndUpdate(
            req.params.id,
            { isActive: false },
            { new: true }
        );

        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        // Deactivate all users in this institute
        await User.updateMany(
            { institute: institute._id },
            { isActive: false }
        );

        res.status(200).json({
            success: true,
            message: "Institute deactivated successfully",
            institute,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Reactivate institute
// @route   PUT /api/superadmin/institutes/:id/reactivate
// @access  Private/SuperAdmin
exports.reactivateInstitute = async (req, res) => {
    try {
        const institute = await Institute.findByIdAndUpdate(
            req.params.id,
            { isActive: true },
            { new: true }
        );

        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        // Reactivate all users in this institute
        await User.updateMany(
            { institute: institute._id },
            { isActive: true }
        );

        res.status(200).json({
            success: true,
            message: "Institute reactivated successfully",
            institute,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create institute owner
// @route   POST /api/superadmin/institutes/:id/owner
// @access  Private/SuperAdmin
exports.createInstituteOwner = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;
        const instituteId = req.params.id;

        // Verify institute exists
        const institute = await Institute.findById(instituteId);
        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "Name and Email are required",
            });
        }

        // Check if user with this email already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        const finalPassword = password || "owner123";

        const owner = await User.create({
            name,
            email,
            password: finalPassword,
            phone,
            role: "institute_owner",
            institute: instituteId,
        });

        res.status(201).json({
            success: true,
            owner: {
                id: owner._id,
                name: owner.name,
                email: owner.email,
                role: owner.role,
                institute: instituteId,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update institute owner
// @route   PUT /api/superadmin/institutes/:id/owners/:ownerId
// @access  Private/SuperAdmin
exports.updateInstituteOwner = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;
        const instituteId = req.params.id;
        const ownerId = req.params.ownerId;

        const owner = await User.findOne({ _id: ownerId, institute: instituteId, role: "institute_owner" });

        if (!owner) {
            return res.status(404).json({
                success: false,
                message: "Owner not found for this institute",
            });
        }

        if (email && email !== owner.email) {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "User with this email already exists",
                });
            }
        }

        if (name) owner.name = name;
        if (email) owner.email = email;
        if (phone) owner.phone = phone;
        if (password) owner.password = password; // Pre-save hook will hash it

        await owner.save();

        res.status(200).json({
            success: true,
            message: "Owner details updated successfully",
            owner: {
                id: owner._id,
                name: owner.name,
                email: owner.email,
                phone: owner.phone,
                role: owner.role,
                institute: instituteId,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all owners for an institute
// @route   GET /api/superadmin/institutes/:id/owners
// @access  Private/SuperAdmin
exports.getInstituteOwners = async (req, res) => {
    try {
        const { skip, limit, page } = getPaginationParams(req.query);
        const total = await User.countDocuments({
            institute: req.params.id,
            role: "institute_owner",
        });
        const owners = await User.find({
            institute: req.params.id,
            role: "institute_owner",
        })
            .select("-password")
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            count: owners.length,
            pagination: getPaginationMetadata(total, page, limit),
            owners,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Hard delete institute and all its data
// @route   DELETE /api/superadmin/institutes/:id/hard
// @access  Private/SuperAdmin
exports.deleteInstitute = async (req, res) => {
    try {
        const instituteId = req.params.id;

        // Verify institute exists
        const institute = await Institute.findById(instituteId);
        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        // Define filter for all models
        const filter = { institute: instituteId };

        // Delete related data concurrently
        await Promise.all([
            User.deleteMany(filter),
            Student.deleteMany(filter),
            Teacher.deleteMany(filter),
            Department.deleteMany(filter),
            Course.deleteMany(filter),
            Class.deleteMany(filter),
            Subject.deleteMany(filter),
            Attendance.deleteMany(filter),
            TeacherAssignment.deleteMany(filter),
            PromotionLog.deleteMany(filter),
            Counter.deleteMany(filter)
        ]);

        // Delete the institute itself
        await Institute.findByIdAndDelete(instituteId);

        res.status(200).json({
            success: true,
            message: "Institute and all associated data permanently deleted",
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get complete overview of an institute (A to Z)
// @route   GET /api/superadmin/institutes/:id/overview
// @access  Private/SuperAdmin
exports.getInstituteOverview = async (req, res) => {
    try {
        const instituteId = req.params.id;

        // Verify institute exists
        const institute = await Institute.findById(instituteId)
            .populate("createdBy", "name email");

        if (!institute) {
            return res.status(404).json({
                success: false,
                message: "Institute not found",
            });
        }

        const filter = { institute: instituteId };

        // Fetch aggressive aggregation data concurrently
        const [
            owners,
            teachers,
            students,
            departments,
            courses,
            classes,
            subjects,
            recentLogs
        ] = await Promise.all([
            User.find({ ...filter, role: "institute_owner" }).select("-password"),
            Teacher.find(filter).populate("department", "name").populate("userId", "name email isActive"),
            Student.find(filter).populate("course", "name").populate("class", "name").populate("userId", "name email isActive").limit(500), // Limiting to prevent massive payload, can paginate later if needed
            Department.find(filter),
            Course.find(filter).populate("department", "name"),
            Class.find(filter).populate("course", "name").populate("department", "name"),
            Subject.find(filter).populate("course", "name").populate("department", "name"),
            PromotionLog.find(filter).sort({ createdAt: -1 }).limit(10).populate("adminId", "name email")
        ]);

        res.status(200).json({
            success: true,
            institute,
            overview: {
                owners,
                teachers,
                students,
                departments,
                courses,
                classes,
                subjects,
                recentPromotionLogs: recentLogs
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
