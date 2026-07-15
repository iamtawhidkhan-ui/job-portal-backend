const express = require("express");
const {
  applyToJob,
  getMyApplications,
  getApplicantsForJob,
  updateApplicationStatus,
  getMyApplicationStats,
  withdrawApplication,
  getAllApplicantsForEmployer,
  getEmployerStats,
  bulkUpdateStatus,
} = require("../controllers/applicationController");
const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const { applyLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

// IMPORTANT: all static routes below (e.g. "/mine", "/stats", "/employer/all")
// must be declared before "/:applicationId..." routes, otherwise Express would
// treat their first path segment as an :applicationId value.

// Jobseeker: view their own applications + stats
router.get("/mine", protect, authorize("jobseeker"), getMyApplications);
router.get("/stats", protect, authorize("jobseeker"), getMyApplicationStats);

// Employer: unified cross-job applicant view + dashboard stats
router.get("/employer/all", protect, authorize("employer"), getAllApplicantsForEmployer);
router.get("/employer/stats", protect, authorize("employer"), getEmployerStats);

// Employer: view applicants for a specific job they posted
router.get("/job/:jobId", protect, authorize("employer"), getApplicantsForJob);

// Jobseeker: apply to a job. upload.any() only activates for multipart/form-data
// requests (jobs with file requirements) — plain JSON applications pass through untouched.
router.post("/:jobId", protect, authorize("jobseeker"), applyLimiter, upload.any(), applyToJob);

// Employer: bulk update multiple applications' status at once
router.put("/bulk-status", protect, authorize("employer"), bulkUpdateStatus);

// Employer: update a single applicant's status
router.put("/:applicationId/status", protect, authorize("employer"), updateApplicationStatus);

// Jobseeker: withdraw their own application
router.delete("/:applicationId", protect, authorize("jobseeker"), withdrawApplication);

module.exports = router;
