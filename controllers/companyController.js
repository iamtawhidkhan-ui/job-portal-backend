const Company = require("../models/Company");
const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");
const serverError = require("../utils/serverError");

// Tunable thresholds for badge tiers — adjust these numbers freely without
// touching the logic below. All are deliberately conservative defaults since
// there's no real usage data yet to calibrate against.
const BADGE_THRESHOLDS = {
  tenureMonths: { rising: 3, established: 12, veteran: 36 },
  activeHirer: { minJobsPosted: 3, minFillRate: 0.3 },
  trustedHirer: { minJobsPosted: 5, minFillRate: 0.5, minTenureMonths: 6 },
  responsiveEmployer: { minApplications: 5, minResponseRate: 0.8 },
};

function monthsBetween(date) {
  const now = new Date();
  return (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
}

async function computeBadges(employerId, memberSince) {
  const tenureMonths = monthsBetween(memberSince);

  const jobs = await Job.find({ postedBy: employerId }).select("_id");
  const jobIds = jobs.map((j) => j._id);
  const jobsPosted = jobs.length;

  const applications = await Application.find({ job: { $in: jobIds } }).select("status job");
  const totalApplications = applications.length;

  const hiredJobIds = new Set(
    applications.filter((a) => a.status === "hired").map((a) => a.job.toString())
  );
  const jobsFilled = hiredJobIds.size;
  const fillRate = jobsPosted > 0 ? jobsFilled / jobsPosted : 0;

  const respondedCount = applications.filter((a) => a.status !== "pending").length;
  const responseRate = totalApplications > 0 ? respondedCount / totalApplications : 0;

  const badges = [];

  // Tenure — pick the single highest tier reached
  const { rising, established, veteran } = BADGE_THRESHOLDS.tenureMonths;
  if (tenureMonths >= veteran) badges.push({ key: "veteran", label: "Veteran Employer" });
  else if (tenureMonths >= established) badges.push({ key: "established", label: "Established Employer" });
  else if (tenureMonths >= rising) badges.push({ key: "rising", label: "Rising Employer" });
  else badges.push({ key: "new", label: "New Employer" });

  // Performance badges — earned independently, can stack
  const activeHirer = BADGE_THRESHOLDS.activeHirer;
  if (jobsPosted >= activeHirer.minJobsPosted && fillRate >= activeHirer.minFillRate) {
    badges.push({ key: "active-hirer", label: "Active Hirer" });
  }

  const trustedHirer = BADGE_THRESHOLDS.trustedHirer;
  if (
    jobsPosted >= trustedHirer.minJobsPosted &&
    fillRate >= trustedHirer.minFillRate &&
    tenureMonths >= trustedHirer.minTenureMonths
  ) {
    badges.push({ key: "trusted-hirer", label: "Trusted Hirer" });
  }

  const responsive = BADGE_THRESHOLDS.responsiveEmployer;
  if (totalApplications >= responsive.minApplications && responseRate >= responsive.minResponseRate) {
    badges.push({ key: "responsive", label: "Responsive Employer" });
  }

  return {
    badges,
    stats: {
      memberSince,
      tenureMonths,
      jobsPosted,
      jobsFilled,
      fillRate: Math.round(fillRate * 100),
      totalApplications,
      responseRate: Math.round(responseRate * 100),
    },
  };
}

// @desc   Get a company's public profile + computed badges (by employer's user ID)
// @route  GET /api/companies/:employerId
// @access Public
const getCompanyProfile = async (req, res) => {
  try {
    const { employerId } = req.params;

    const employer = await User.findOne({ _id: employerId, role: "employer" }).select(
      "name companyName createdAt"
    );
    if (!employer) {
      return res.status(404).json({ message: "Employer not found" });
    }

    const company = await Company.findOne({ employer: employerId });
    const { badges, stats } = await computeBadges(employerId, employer.createdAt);

    res.status(200).json({
      companyName: employer.companyName || employer.name,
      profile: company || null,
      badges,
      stats,
    });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Invalid employer ID format" });
    }
    serverError(res, "Server error fetching company profile", error);
  }
};

// @desc   Get the logged-in employer's own company profile (for editing)
// @route  GET /api/companies/mine
// @access Private (employer only)
const getMyCompanyProfile = async (req, res) => {
  try {
    const company = await Company.findOne({ employer: req.user._id });
    res.status(200).json({ profile: company || null });
  } catch (error) {
    serverError(res, "Server error fetching your company profile", error);
  }
};

// @desc   Create or update the logged-in employer's company profile
// @route  POST /api/companies
// @access Private (employer only)
const upsertCompanyProfile = async (req, res) => {
  try {
    const { history, hqAddress, contactEmail, contactPhone, website } = req.body;

    // operatingCountries may arrive as a JSON string (multipart) or a real array (JSON)
    let operatingCountries = [];
    if (req.body.operatingCountries) {
      operatingCountries =
        typeof req.body.operatingCountries === "string"
          ? JSON.parse(req.body.operatingCountries)
          : req.body.operatingCountries;
    }

    const updates = {
      history,
      hqAddress,
      contactEmail,
      contactPhone,
      website,
      operatingCountries,
    };

    if (req.file) {
      updates.coverImage = `/uploads/images/${req.file.filename}`;
    }

    const company = await Company.findOneAndUpdate(
      { employer: req.user._id },
      { ...updates, employer: req.user._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ message: "Company profile saved", profile: company });
  } catch (error) {
    serverError(res, "Server error saving company profile", error);
  }
};

module.exports = { getCompanyProfile, getMyCompanyProfile, upsertCompanyProfile };
