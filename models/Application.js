const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "shortlisted", "interview", "hired", "rejected"],
      default: "pending",
    },
    // Responses to the job's employer-defined applicationRequirements
    answers: {
      type: [
        {
          label: { type: String, required: true },
          type: { type: String, enum: ["link", "file", "text"], required: true },
          value: { type: String, required: true }, // URL, plain text, or uploaded file path
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

// Prevent the same user from applying to the same job twice
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

module.exports = mongoose.model("Application", applicationSchema);
