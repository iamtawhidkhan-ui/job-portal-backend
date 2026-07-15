const Application = require("../models/Application");
const Job = require("../models/Job");
const serverError = require("../utils/serverError");

// @desc   Apply for a job
// @route  POST /api/applications/:jobId
// @access Private (jobseeker only)
// Accepts either plain JSON (jobs with no custom requirements) or
// multipart/form-data (jobs with custom requirements, possibly including file uploads).
// Text/link answers arrive as a JSON string in req.body.answers; matching files
// arrive in req.files, keyed by the requirement's label.
const applyToJob = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Optional: block applying after the deadline has passed
    if (job.deadline && new Date(job.deadline) < new Date()) {
      return res.status(400).json({ message: "The application deadline for this job has passed" });
    }

    // Parse submitted answers (text/link requirements), if any.
    // req.body can be `undefined` here — when applying to a job with no custom
    // requirements, the frontend sends a bodyless POST with no Content-Type at
    // all, which express.json() simply skips rather than defaulting to {}.
    let submittedAnswers = [];
    if (req.body?.answers) {
      try {
        submittedAnswers = JSON.parse(req.body.answers);
      } catch (e) {
        return res.status(400).json({ message: "Invalid answers format" });
      }
    }

    // Merge in any uploaded files, matched to their requirement by label
    const uploadedFiles = req.files || [];
    uploadedFiles.forEach((file) => {
      submittedAnswers.push({
        label: file.fieldname,
        type: "file",
        value: `/uploads/applications/${file.filename}`,
      });
    });

    // Validate every required item defined on the job has a matching answer
    const requirements = job.applicationRequirements || [];
    const missing = requirements.filter((reqItem) => {
      if (!reqItem.required) return false;
      const answer = submittedAnswers.find((a) => a.label === reqItem.label);
      return !answer || !answer.value?.toString().trim();
    });

    if (missing.length > 0) {
      return res.status(400).json({
        message: `Missing required information: ${missing.map((m) => m.label).join(", ")}`,
      });
    }

    const application = await Application.create({
      job: jobId,
      applicant: req.user._id,
      answers: submittedAnswers,
    });

    res.status(201).json({ message: "Application submitted successfully", application });
  } catch (error) {
    // Duplicate key error from the unique (job, applicant) index
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already applied to this job" });
    }
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid job ID format" });
    }
    serverError(res, "Server error submitting application", error);
  }
};

// @desc   Get all applications submitted by the logged-in user
// @route  GET /api/applications/mine
// @access Private (jobseeker only)
const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user._id })
      .populate({
        path: "job",
        select: "title companyName location type salary deadline",
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ applications });
  } catch (error) {
    serverError(res, "Server error fetching your applications", error);
  }
};

// @desc   Get all applicants for a specific job (employer viewing their own job's applicants)
// @route  GET /api/applications/job/:jobId
// @access Private (employer, must own the job)
const getApplicantsForJob = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only view applicants for jobs you posted" });
    }

    const applications = await Application.find({ job: jobId })
      .populate("applicant", "name email phone skills resumeLink profilePhoto bio")
      .sort({ createdAt: -1 });

    res.status(200).json({ applications });
  } catch (error) {
    serverError(res, "Server error fetching applicants", error);
  }
};

// @desc   Update application status (employer reviewing an applicant)
// @route  PUT /api/applications/:applicationId/status
// @access Private (employer, must own the job the application belongs to)
const updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status } = req.body;

    const validStatuses = ["pending", "shortlisted", "interview", "hired", "rejected"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(", ")}` });
    }

    const application = await Application.findById(applicationId).populate("job");
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only update applications for jobs you posted" });
    }

    application.status = status;
    await application.save();

    res.status(200).json({ message: "Application status updated", application });
  } catch (error) {
    serverError(res, "Server error updating application status", error);
  }
};

// @desc   Get application stats for the logged-in jobseeker (counts by status)
// @route  GET /api/applications/stats
// @access Private (jobseeker only)
const getMyApplicationStats = async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user._id }).select("status");

    const stats = {
      total: applications.length,
      pending: 0,
      shortlisted: 0,
      interview: 0,
      hired: 0,
      rejected: 0,
    };
    applications.forEach((a) => {
      if (stats[a.status] !== undefined) stats[a.status] += 1;
    });

    res.status(200).json({ stats });
  } catch (error) {
    serverError(res, "Server error fetching application stats", error);
  }
};

// @desc   Withdraw (delete) your own application
// @route  DELETE /api/applications/:applicationId
// @access Private (jobseeker only, must be the applicant)
const withdrawApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const application = await Application.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.applicant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only withdraw your own applications" });
    }

    await application.deleteOne();
    res.status(200).json({ message: "Application withdrawn successfully" });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid application ID format" });
    }
    serverError(res, "Server error withdrawing application", error);
  }
};

// @desc   Get every applicant across all jobs posted by the logged-in employer
//         (unified cross-job view, optionally filtered by job or status)
// @route  GET /api/applications/employer/all?jobId=&status=
// @access Private (employer only)
const getAllApplicantsForEmployer = async (req, res) => {
  try {
    const { jobId, status } = req.query;

    // Only consider jobs owned by this employer
    const myJobs = await Job.find({ postedBy: req.user._id }).select("_id");
    const myJobIds = myJobs.map((j) => j._id);
    const myJobIdStrings = myJobIds.map((id) => id.toString());

    const query = { job: { $in: myJobIds } };

    // IMPORTANT: jobId must be a plain string AND one of this employer's own jobs.
    // Never assign req.query values to a Mongo filter directly — a crafted query
    // string (e.g. ?jobId[$ne]=null) can produce an object here instead of a string,
    // which would silently override the $in ownership check above and leak every
    // employer's applicants, not just this one's.
    if (jobId && typeof jobId === "string" && myJobIdStrings.includes(jobId)) {
      query.job = jobId;
    }

    const validStatuses = ["pending", "shortlisted", "interview", "hired", "rejected"];
    if (status && typeof status === "string" && validStatuses.includes(status)) {
      query.status = status;
    }

    const applications = await Application.find(query)
      .populate("applicant", "name email phone skills resumeLink profilePhoto bio")
      .populate("job", "title companyName")
      .sort({ createdAt: -1 });

    res.status(200).json({ applications });
  } catch (error) {
    serverError(res, "Server error fetching applicants", error);
  }
};

// @desc   Get quick stats for the employer dashboard
// @route  GET /api/applications/employer/stats
// @access Private (employer only)
const getEmployerStats = async (req, res) => {
  try {
    const myJobs = await Job.find({ postedBy: req.user._id }).select("_id deadline");
    const myJobIds = myJobs.map((j) => j._id);
    const activeJobs = myJobs.filter((j) => !j.deadline || new Date(j.deadline) >= new Date()).length;

    const applications = await Application.find({ job: { $in: myJobIds } }).select("status");

    const stats = {
      activeJobs,
      totalJobs: myJobs.length,
      totalApplicants: applications.length,
      pendingReview: applications.filter((a) => a.status === "pending").length,
      inInterview: applications.filter((a) => a.status === "interview").length,
      hired: applications.filter((a) => a.status === "hired").length,
    };

    res.status(200).json({ stats });
  } catch (error) {
    serverError(res, "Server error fetching employer stats", error);
  }
};

// @desc   Update status for multiple applications at once
// @route  PUT /api/applications/bulk-status
// @access Private (employer only, must own every job involved)
const bulkUpdateStatus = async (req, res) => {
  try {
    const { applicationIds, status } = req.body;

    const validStatuses = ["pending", "shortlisted", "interview", "hired", "rejected"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(", ")}` });
    }
    if (!Array.isArray(applicationIds) || applicationIds.length === 0) {
      return res.status(400).json({ message: "applicationIds must be a non-empty array" });
    }

    const applications = await Application.find({ _id: { $in: applicationIds } }).populate("job");

    // Ensure the employer owns every job these applications belong to
    const unauthorized = applications.some(
      (a) => a.job.postedBy.toString() !== req.user._id.toString()
    );
    if (unauthorized) {
      return res.status(403).json({ message: "You can only update applications for jobs you posted" });
    }

    await Application.updateMany(
      { _id: { $in: applicationIds } },
      { $set: { status } }
    );

    res.status(200).json({ message: `${applications.length} application(s) updated to ${status}` });
  } catch (error) {
    serverError(res, "Server error updating applications", error);
  }
};

module.exports = {
  applyToJob,
  getMyApplications,
  getApplicantsForJob,
  updateApplicationStatus,
  getMyApplicationStats,
  withdrawApplication,
  getAllApplicantsForEmployer,
  getEmployerStats,
  bulkUpdateStatus,
};
