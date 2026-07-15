const express = require("express");
const {
  getAllJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  getMyJobs,
  duplicateJob,
} = require("../controllers/jobController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// IMPORTANT: static route "/mine/list" must be declared BEFORE "/:id",
// otherwise Express would treat "mine" as an :id value.
router.get("/mine/list", protect, authorize("employer"), getMyJobs);

router.get("/", getAllJobs);
router.get("/:id", getJobById);

router.post("/", protect, authorize("employer"), createJob);
router.post("/:id/duplicate", protect, authorize("employer"), duplicateJob);
router.put("/:id", protect, authorize("employer"), updateJob);
router.delete("/:id", protect, authorize("employer"), deleteJob);

module.exports = router;
