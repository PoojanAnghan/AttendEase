const User = require("../models/User.model");
const Student = require("../models/Student.model");
const Teacher = require("../models/Teacher.model");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

// Generate JWT Token
const generateToken = (id, instituteId) => {
  const payload = { id };
  if (instituteId) payload.instituteId = instituteId;
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Private (Admin creates users)
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    // Institute comes from the authenticated admin's institute
    const institute = req.user.institute;

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || "student",
      institute,
    });

    const token = generateToken(user._id, user.institute);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        instituteId: user.institute,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log(`Debug Login - Email: ${email}`);
    const checkUser = await User.findOne({ email });
    console.log(`Debug Login - User Found in DB: ${!!checkUser}`);

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select("+password").populate("institute", "name code");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Check if password matches
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Check if user is active
    if (user.isActive === false) {
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials!",
      });
    }

    // Check if the user's institute is active
    if (user.role !== "superadmin" && user.institute) {
      const instituteData = await mongoose.model("Institute").findById(user.institute);
      if (instituteData && instituteData.isActive === false) {
        return res.status(401).json({
          success: false,
          message: "Your institute's account has been deactivated. Please contact support.",
        });
      }
    }

    const token = generateToken(user._id, user.institute);

    // Get additional profile data based on role
    let profileData = null;
    if (user.role === "student") {
      profileData = await Student.findOne({ userId: user._id }).populate(
        "class"
      );
    } else if (user.role === "teacher") {
      profileData = await Teacher.findOne({ userId: user._id }).populate(
        "subjects"
      ).populate("department");

      // Check if any of the teacher's departments are active
      if (profileData && profileData.department) {
        const activeDepts = profileData.department.filter(d => d.isActive);
        if (activeDepts.length === 0) {
          return res.status(401).json({
            success: false,
            message: "Your department has been deactivated. Please contact the administrator.",
          });
        }
      }
    }

    // Additional check for students
    if (user.role === "student" && profileData && profileData.class) {
      const cls = await mongoose.model("Class").findById(profileData.class).populate("department");
      if (cls && cls.department && !cls.department.isActive) {
        return res.status(401).json({
          success: false,
          message: "Your department has been deactivated. Please contact the administrator.",
        });
      }
    }

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        instituteId: user.institute,
        phone: user.phone,
        profile: profileData,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("institute", "name code");

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update current user profile
// @route   PUT /api/auth/update-profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Update basic fields
    if (name) user.name = name;
    if (req.body.email && req.body.email !== user.email) {
      const existingUser = await User.findOne({ email: req.body.email });
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        return res.status(400).json({ success: false, message: "Email is already in use by another user" });
      }
      user.email = req.body.email;
    }
    if (phone !== undefined) user.phone = phone;

    // Password change
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: "Current password is required to set a new password" });
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: "Current password is incorrect" });
      }
      user.password = newPassword;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        instituteId: user.institute,
        phone: user.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};
