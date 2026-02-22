const { body, validationResult } = require("express-validator");

const validateTeacherAssignment = [
    body("teacherId")
        .notEmpty()
        .withMessage("Teacher ID is required")
        .isMongoId()
        .withMessage("Invalid Teacher ID format"),
    body("subjectId")
        .notEmpty()
        .withMessage("Subject ID is required")
        .isMongoId()
        .withMessage("Invalid Subject ID format"),
    body("classId")
        .notEmpty()
        .withMessage("Class ID is required")
        .isMongoId()
        .withMessage("Invalid Class ID format"),
    body("year")
        .notEmpty()
        .withMessage("Year is required")
        .isNumeric()
        .withMessage("Year must be a number"),
    body("semester")
        .notEmpty()
        .withMessage("Semester is required")
        .isNumeric()
        .withMessage("Semester must be a number"),
    body("academicYear")
        .optional()
        .isString()
        .withMessage("Academic Year must be a string"),
];

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation Error",
            errors: errors.array(),
        });
    }
    next();
};

module.exports = {
    validateTeacherAssignment,
    validate,
};
