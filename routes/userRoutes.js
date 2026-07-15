const express = require("express");
const { getProfile, updateProfile, updateProfilePhoto } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const uploadImage = require("../middleware/uploadImage");

const router = express.Router();

router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.post("/photo", protect, uploadImage.single("photo"), updateProfilePhoto);

module.exports = router;
