const SavedJob = require("../models/SavedJob");
const Job = require("../models/Job");
const serverError = require("../utils/serverError");

// @desc   Save (bookmark) a job
// @route  POST /api/saved-jobs/:jobId
// @access Private (jobseeker only)
const saveJob = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const saved = await SavedJob.create({ job: jobId, user: req.user._id });
    res.status(201).json({ message: "Job saved", saved });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You've already saved this job" });
    }
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid job ID format" });
    }
    serverError(res, "Server error saving job", error);
  }
};

// @desc   Remove a saved job (unbookmark)
// @route  DELETE /api/saved-jobs/:jobId
// @access Private (jobseeker only)
const unsaveJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const result = await SavedJob.findOneAndDelete({ job: jobId, user: req.user._id });

    if (!result) {
      return res.status(404).json({ message: "Saved job not found" });
    }

    res.status(200).json({ message: "Job removed from saved list" });
  } catch (error) {
    serverError(res, "Server error removing saved job", error);
  }
};

// @desc   Get all jobs the logged-in user has saved
// @route  GET /api/saved-jobs
// @access Private (jobseeker only)
const getSavedJobs = async (req, res) => {
  try {
    const saved = await SavedJob.find({ user: req.user._id })
      .populate("job")
      .sort({ createdAt: -1 });

    // Filter out any entries whose job was later deleted
    const savedJobs = saved.filter((s) => s.job !== null);

    res.status(200).json({ savedJobs });
  } catch (error) {
    serverError(res, "Server error fetching saved jobs", error);
  }
};

module.exports = { saveJob, unsaveJob, getSavedJobs };
