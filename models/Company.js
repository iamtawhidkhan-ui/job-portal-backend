const mongoose = require("mongoose");

const companySchema = new mongoose.Schema(
  {
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one company profile per employer account
    },
    coverImage: {
      type: String, // uploaded image path
      default: "",
    },
    history: {
      type: String, // free-text company story/description
      default: "",
      maxlength: 2000,
    },
    operatingCountries: {
      type: [String],
      default: [],
    },
    hqAddress: {
      type: String,
      default: "",
    },
    contactEmail: {
      type: String,
      default: "",
    },
    contactPhone: {
      type: String,
      default: "",
    },
    website: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Company", companySchema);
