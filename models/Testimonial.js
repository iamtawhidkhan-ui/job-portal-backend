const mongoose = require("mongoose");

const testimonialSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one testimonial per user — resubmitting updates it instead of duplicating
    },
    quote: {
      type: String,
      required: [true, "Please share a short quote"],
      trim: true,
      maxlength: [300, "Please keep your testimonial under 300 characters"],
    },
    // Free-text so jobseekers can describe their role/title and employers their
    // company — not strictly tied to any single profile field.
    displayRole: {
      type: String,
      required: [true, "Please provide a role or title to display"],
      trim: true,
      maxlength: 80,
    },
    approved: {
      type: Boolean,
      default: true, // no admin/moderation role exists yet — see note in controller
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Testimonial", testimonialSchema);
