const jwt = require("jsonwebtoken");
const User = require("../models/User.model");

// Protect routes - Check if user is authenticated
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check if token exists in headers
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized to access this route",
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "User not found",
        });
      }

      if (req.user.isActive === false) {
        return res.status(401).json({
          success: false,
          message: "Account is inactive. Please contact administrator.",
        });
      }

      if (req.user.role !== "superadmin" && req.user.institute) {
        const mongoose = require("mongoose");
        const instituteData = await mongoose.model("Institute").findById(req.user.institute);
        if (instituteData && instituteData.isActive === false) {
          return res.status(401).json({
            success: false,
            message: "Your institute's account has been deactivated. Please contact support.",
          });
        }
      }

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Not authorized to access this route",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`,
      });
    }
    next();
  };
};

// Attach institute ID from authenticated user to req.institute
// This is used by downstream controllers to scope queries to the user's institute
exports.attachInstitute = (req, res, next) => {
  if (req.user && req.user.institute) {
    req.institute = req.user.institute;
  }
  next();
};
