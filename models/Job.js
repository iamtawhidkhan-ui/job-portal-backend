const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Job title is required"],
      trim: true,
    },
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
    },
    type: {
      type: String,
      enum: ["Full-time", "Part-time", "Remote", "Internship", "Contract"],
      required: [true, "Job type is required"],
    },
    category: {
      type: String,
      required: [true, "Job category is required"],
    },
    salary: {
      type: String,
      default: "Negotiable",
    },
    description: {
      type: String,
      required: [true, "Job description is required"],
    },
    requirements: {
      type: [String],
      default: [],
    },
    deadline: {
      type: Date,
      required: [true, "Application deadline is required"],
    },
    // Employer-defined extra items a jobseeker must provide when applying
    // (e.g. portfolio link, updated CV upload, short text answer)
    applicationRequirements: {
      type: [
        {
          label: { type: String, required: true, trim: true },
          type: { type: String, enum: ["link", "file", "text"], required: true },
          required: { type: Boolean, default: true },
        },
      ],
      default: [],
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Job", jobSchema);
