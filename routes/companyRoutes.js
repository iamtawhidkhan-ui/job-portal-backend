const express = require("express");
const {
  getCompanyProfile,
  getMyCompanyProfile,
  upsertCompanyProfile,
} = require("../controllers/companyController");
const { protect, authorize } = require("../middleware/authMiddleware");
const uploadImage = require("../middleware/uploadImage");

const router = express.Router();

// Static routes before "/:employerId" to avoid "mine" being read as an ID
router.get("/mine", protect, authorize("employer"), getMyCompanyProfile);
router.post("/", protect, authorize("employer"), uploadImage.single("coverImage"), upsertCompanyProfile);
router.get("/:employerId", getCompanyProfile);

module.exports = router;
