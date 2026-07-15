const User = require("../models/User");
const serverError = require("../utils/serverError");

// @desc   Get logged-in user's profile
// @route  GET /api/users/profile
// @access Private
const getProfile = async (req, res) => {
  try {
    // req.user is already set (minus password) by the protect middleware
    res.status(200).json({ user: req.user });
  } catch (error) {
    serverError(res, "Server error fetching profile", error);
  }
};

// @desc   Update logged-in user's profile
// @route  PUT /api/users/profile
// @access Private
const updateProfile = async (req, res) => {
  try {
    const allowedFields = ["name", "phone", "bio", "companyName", "skills", "resumeLink"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    res.status(200).json({ message: "Profile updated successfully", user: updatedUser });
  } catch (error) {
    serverError(res, "Server error updating profile", error);
  }
};

// @desc   Upload/replace the logged-in user's profile photo
// @route  POST /api/users/photo
// @access Private
const updateProfilePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file was provided" });
    }

    const photoPath = `/uploads/images/${req.file.filename}`;
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { profilePhoto: photoPath },
      { new: true }
    ).select("-password");

    res.status(200).json({ message: "Profile photo updated", user: updatedUser });
  } catch (error) {
    serverError(res, "Server error updating profile photo", error);
  }
};

module.exports = { getProfile, updateProfile, updateProfilePhoto };
