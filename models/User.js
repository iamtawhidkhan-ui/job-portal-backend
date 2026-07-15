const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["employer", "jobseeker"],
      required: [true, "Role is required"],
    },
    phone: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      default: "",
    },
    companyName: {
      // only relevant for employer role
      type: String,
      default: "",
    },
    skills: {
      // only relevant for jobseeker role
      type: [String],
      default: [],
    },
    resumeLink: {
      type: String,
      default: "",
    },
    profilePhoto: {
      // uploaded image path, e.g. /uploads/profiles/xyz.jpg
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
