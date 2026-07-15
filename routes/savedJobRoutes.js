const express = require("express");
const { saveJob, unsaveJob, getSavedJobs } = require("../controllers/savedJobController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, authorize("jobseeker"), getSavedJobs);
router.post("/:jobId", protect, authorize("jobseeker"), saveJob);
router.delete("/:jobId", protect, authorize("jobseeker"), unsaveJob);

module.exports = router;
