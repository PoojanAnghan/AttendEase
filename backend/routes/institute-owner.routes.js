const express = require("express");
const router = express.Router();
const {
    getDashboardStats,
    getMyInstitute,
    updateMyInstitute,
    createAdmin,
    getAllAdmins,
    updateAdmin,
    deactivateAdmin,
    reactivateAdmin,
    deleteAdmin,
} = require("../controllers/institute-owner.controller");
const { protect, authorize, attachInstitute } = require("../middleware/auth.middleware");

// All routes require authentication and institute_owner role
router.use(protect);
router.use(authorize("institute_owner"));
router.use(attachInstitute);

// Dashboard
router.get("/dashboard", getDashboardStats);

// Institute management
router.route("/institute")
    .get(getMyInstitute)
    .put(updateMyInstitute);

// Admin management
router.route("/admins")
    .get(getAllAdmins)
    .post(createAdmin);

router.route("/admins/:id")
    .put(updateAdmin)
    .delete(deactivateAdmin);

router.put("/admins/:id/reactivate", reactivateAdmin);
router.delete("/admins/:id/permanent", deleteAdmin);

module.exports = router;
