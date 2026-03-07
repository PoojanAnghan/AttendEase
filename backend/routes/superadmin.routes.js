const express = require("express");
const router = express.Router();
const {
    getDashboardStats,
    createInstitute,
    getAllInstitutes,
    getInstituteById,
    updateInstitute,
    deactivateInstitute,
    reactivateInstitute,
    createInstituteOwner,
    getInstituteOwners,
    deleteInstitute,
    getInstituteOverview,
    updateInstituteOwner,
} = require("../controllers/superadmin.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

// All routes require authentication and superadmin role
router.use(protect);
router.use(authorize("superadmin"));

// Dashboard
router.get("/dashboard", getDashboardStats);

// Institute CRUD
router.route("/institutes")
    .get(getAllInstitutes)
    .post(createInstitute);

router.route("/institutes/:id")
    .get(getInstituteById)
    .put(updateInstitute)
    .delete(deactivateInstitute);

router.delete("/institutes/:id/hard", deleteInstitute);
router.get("/institutes/:id/overview", getInstituteOverview);

// Institute owners
router.put("/institutes/:id/reactivate", reactivateInstitute);
router.post("/institutes/:id/owner", createInstituteOwner);
router.put("/institutes/:id/owners/:ownerId", updateInstituteOwner);
router.get("/institutes/:id/owners", getInstituteOwners);

module.exports = router;
