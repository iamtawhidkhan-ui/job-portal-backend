const express = require("express");
const {
  getTestimonials,
  getMyTestimonial,
  submitTestimonial,
  deleteMyTestimonial,
} = require("../controllers/testimonialController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getTestimonials);
router.get("/mine", protect, getMyTestimonial);
router.post("/", protect, submitTestimonial);
router.delete("/mine", protect, deleteMyTestimonial);

module.exports = router;
