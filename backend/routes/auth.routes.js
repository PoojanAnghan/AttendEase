const express = require("express");
const router = express.Router();
const {
  register,
  login,
  getMe,
  logout,
  updateProfile,
} = require("../controllers/auth.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

router.post("/register", protect, authorize("admin"), register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/update-profile", protect, updateProfile);
router.post("/logout", protect, logout);

module.exports = router;
