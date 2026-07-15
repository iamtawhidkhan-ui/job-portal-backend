const Job = require("../models/Job");
const serverError = require("../utils/serverError");

// Escapes regex special characters so user search input is always treated as a
// literal substring match — without this, a crafted pattern (e.g. "(a+)+$") passed
// straight into $regex could cause catastrophic backtracking (ReDoS) on the DB.
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// @desc   Get all jobs (with optional search by title and filter by category)
// @route  GET /api/jobs?search=&category=&type=&location=&page=&limit=
// @access Public
const getAllJobs = async (req, res) => {
  try {
    const { search, category, type, location, page = 1, limit = 10 } = req.query;

    const query = {};

    // Guard against non-string values too — Express's query parser supports bracket
    // notation (e.g. ?search[$ne]=x), which would otherwise hand a raw Mongo operator
    // object to $regex instead of the plain string we expect.
    if (search && typeof search === "string") {
      query.title = { $regex: escapeRegex(search), $options: "i" };
    }
    if (category && typeof category === "string") {
      query.category = { $regex: `^${escapeRegex(category)}$`, $options: "i" };
    }
    if (type && typeof type === "string") {
      query.type = type;
    }
    if (location && typeof location === "string") {
      query.location = { $regex: escapeRegex(location), $options: "i" };
    }

    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.max(parseInt(limit), 1);
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(query)
        .populate("postedBy", "name companyName email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Job.countDocuments(query),
    ]);

    res.status(200).json({
      jobs,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    serverError(res, "Server error fetching jobs", error);
  }
};

// @desc   Get single job by ID
// @route  GET /api/jobs/:id
// @access Public
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate("postedBy", "name companyName email");

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    res.status(200).json({ job });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid job ID format" });
    }
    serverError(res, "Server error fetching job", error);
  }
};

// @desc   Create a new job post
// @route  POST /api/jobs
// @access Private (employer only)
const createJob = async (req, res) => {
  try {
    const { title, companyName, location, type, category, salary, description, requirements, deadline, applicationRequirements } = req.body;

    if (!title || !companyName || !location || !type || !category || !description || !deadline) {
      return res.status(400).json({ message: "Please provide all required job fields" });
    }

    const job = await Job.create({
      title,
      companyName,
      location,
      type,
      category,
      salary,
      description,
      requirements: requirements || [],
      deadline,
      applicationRequirements: applicationRequirements || [],
      postedBy: req.user._id,
    });

    res.status(201).json({ message: "Job posted successfully", job });
  } catch (error) {
    serverError(res, "Server error creating job", error);
  }
};

// @desc   Update a job post (only by the employer who posted it)
// @route  PUT /api/jobs/:id
// @access Private (employer, owner only)
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only update jobs you posted" });
    }

    const allowedFields = [
      "title", "companyName", "location", "type", "category",
      "salary", "description", "requirements", "deadline", "applicationRequirements",
    ];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        job[field] = req.body[field];
      }
    });

    await job.save();

    res.status(200).json({ message: "Job updated successfully", job });
  } catch (error) {
    serverError(res, "Server error updating job", error);
  }
};

// @desc   Delete a job post (only by the employer who posted it)
// @route  DELETE /api/jobs/:id
// @access Private (employer, owner only)
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete jobs you posted" });
    }

    await job.deleteOne();

    res.status(200).json({ message: "Job deleted successfully" });
  } catch (error) {
    serverError(res, "Server error deleting job", error);
  }
};

// @desc   Get jobs posted by the logged-in employer
// @route  GET /api/jobs/mine/list
// @access Private (employer only)
const getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ jobs });
  } catch (error) {
    serverError(res, "Server error fetching your jobs", error);
  }
};

// @desc   Duplicate an existing job post (owner only) — copies all fields except
//         the deadline, which is cleared so the employer sets a fresh one.
// @route  POST /api/jobs/:id/duplicate
// @access Private (employer, owner only)
const duplicateJob = async (req, res) => {
  try {
    const original = await Job.findById(req.params.id);
    if (!original) {
      return res.status(404).json({ message: "Job not found" });
    }
    if (original.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only duplicate jobs you posted" });
    }

    const duplicate = await Job.create({
      title: `${original.title} (Copy)`,
      companyName: original.companyName,
      location: original.location,
      type: original.type,
      category: original.category,
      salary: original.salary,
      description: original.description,
      requirements: original.requirements,
      applicationRequirements: original.applicationRequirements,
      deadline: original.deadline, // employer can adjust this via Edit right after
      postedBy: req.user._id,
    });

    res.status(201).json({ message: "Job duplicated successfully", job: duplicate });
  } catch (error) {
    serverError(res, "Server error duplicating job", error);
  }
};

module.exports = { getAllJobs, getJobById, createJob, updateJob, deleteJob, getMyJobs, duplicateJob };
