const User = require("../models/User.model");
const Institute = require("../models/Institute.model");
const Student = require("../models/Student.model");
const Teacher = require("../models/Teacher.model");
const Department = require("../models/Department.model");
const Course = require("../models/Course.model");
const Class = require("../models/Class.model");

// @desc    Get dashboard stats for own institute
// @route   GET /api/institute-owner/dashboard
// @access  Private/InstituteOwner
exports.getDashboardStats = async (req, res) => {
    try {
        const instituteId = req.institute;
        const totalAdmins = await User.countDocuments({ institute: instituteId, role: "admin" });
        const totalTeachers = await Teacher.countDocuments({ institute: instituteId });
        const totalStudents = await Student.countDocuments({ institute: instituteId });
        const totalDepartments = await Department.countDocuments({ institute: instituteId });
        const totalCourses = await Course.countDocuments({ institute: instituteId });
        const totalClasses = await Class.countDocuments({ institute: instituteId });

        res.status(200).json({
            success: true,
            stats: {
                totalAdmins,
                totalTeachers,
                totalStudents,
                totalDepartments,
                totalCourses,
                totalClasses,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get own institute details
// @route   GET /api/institute-owner/institute
// @access  Private/InstituteOwner
exports.getMyInstitute = async (req, res) => {
    try {
        const institute = await Institute.findById(req.institute);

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
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update own institute details
// @route   PUT /api/institute-owner/institute
// @access  Private/InstituteOwner
exports.updateMyInstitute = async (req, res) => {
    try {
        const { name, address, phone, email, logo } = req.body;

        const institute = await Institute.findByIdAndUpdate(
            req.institute,
            { name, address, phone, email, logo },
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
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create admin for own institute
// @route   POST /api/institute-owner/admins
// @access  Private/InstituteOwner
exports.createAdmin = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "Name and Email are required",
            });
        }

        // Check if user with this email already exists
        const existingEmail = await User.findOne({ email });
        if (existingEmail) {
            return res.status(400).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        // Check if user with this phone already exists (if phone is provided)
        if (phone) {
            const existingPhone = await User.findOne({ phone });
            if (existingPhone) {
                return res.status(400).json({
                    success: false,
                    message: "User with this phone number already exists",
                });
            }
        }

        const finalPassword = password || "password123";

        const admin = await User.create({
            name,
            email,
            password: finalPassword,
            phone,
            role: "admin",
            institute: req.institute,
        });

        res.status(201).json({
            success: true,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                phone: admin.phone,
                institute: admin.institute,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all admins for own institute
// @route   GET /api/institute-owner/admins
// @access  Private/InstituteOwner
exports.getAllAdmins = async (req, res) => {
    try {
        const admins = await User.find({
            institute: req.institute,
            role: "admin",
        }).select("-password");

        res.status(200).json({
            success: true,
            count: admins.length,
            admins,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update admin
// @route   PUT /api/institute-owner/admins/:id
// @access  Private/InstituteOwner
exports.updateAdmin = async (req, res) => {
    try {
        const { name, phone, password, isActive } = req.body;

        const admin = await User.findOne({
            _id: req.params.id,
            institute: req.institute,
            role: "admin",
        });

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found in your institute",
            });
        }

        if (name) admin.name = name;
        if (password) admin.password = password;
        if (isActive !== undefined) admin.isActive = isActive;

        if (phone !== undefined && phone !== admin.phone) {
            if (phone) {
                const existingPhone = await User.findOne({ phone, _id: { $ne: admin._id } });
                if (existingPhone) {
                    return res.status(400).json({
                        success: false,
                        message: "User with this phone number already exists",
                    });
                }
            }
            admin.phone = phone;
        }

        await admin.save();

        res.status(200).json({
            success: true,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                phone: admin.phone,
                isActive: admin.isActive,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Deactivate admin
// @route   DELETE /api/institute-owner/admins/:id
// @access  Private/InstituteOwner
exports.deactivateAdmin = async (req, res) => {
    try {
        const admin = await User.findOneAndUpdate(
            { _id: req.params.id, institute: req.institute, role: "admin" },
            { isActive: false },
            { new: true }
        );

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found in your institute",
            });
        }

        res.status(200).json({
            success: true,
            message: "Admin deactivated successfully",
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Reactivate admin
// @route   PUT /api/institute-owner/admins/:id/reactivate
// @access  Private/InstituteOwner
exports.reactivateAdmin = async (req, res) => {
    try {
        const admin = await User.findOneAndUpdate(
            { _id: req.params.id, institute: req.institute, role: "admin" },
            { isActive: true },
            { new: true }
        );

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found in your institute",
            });
        }

        res.status(200).json({
            success: true,
            message: "Admin reactivated successfully",
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete admin permanently
// @route   DELETE /api/institute-owner/admins/:id/permanent
// @access  Private/InstituteOwner
exports.deleteAdmin = async (req, res) => {
    try {
        const admin = await User.findOneAndDelete({
            _id: req.params.id,
            institute: req.institute,
            role: "admin",
        });

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found in your institute",
            });
        }

        res.status(200).json({
            success: true,
            message: "Admin deleted permanently",
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
