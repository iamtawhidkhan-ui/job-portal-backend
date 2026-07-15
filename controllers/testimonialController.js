const Testimonial = require("../models/Testimonial");
const serverError = require("../utils/serverError");

// @desc   Get approved testimonials for public display (homepage)
// @route  GET /api/testimonials?limit=6
// @access Public
const getTestimonials = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 6, 20);

    const testimonials = await Testimonial.find({ approved: true })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({
      testimonials: testimonials.map((t) => ({
        _id: t._id,
        quote: t.quote,
        displayRole: t.displayRole,
        name: t.user?.name || "CareerPath User",
        createdAt: t.createdAt,
      })),
    });
  } catch (error) {
    serverError(res, "Server error fetching testimonials", error);
  }
};

// @desc   Get the logged-in user's own testimonial, if they've submitted one
// @route  GET /api/testimonials/mine
// @access Private
const getMyTestimonial = async (req, res) => {
  try {
    const testimonial = await Testimonial.findOne({ user: req.user._id });
    res.status(200).json({ testimonial: testimonial || null });
  } catch (error) {
    serverError(res, "Server error fetching your testimonial", error);
  }
};

// @desc   Submit or update your own testimonial (one per user)
// @route  POST /api/testimonials
// @access Private
const submitTestimonial = async (req, res) => {
  try {
    const { quote, displayRole } = req.body;

    if (!quote || !displayRole) {
      return res.status(400).json({ message: "Please provide both a quote and a role/title" });
    }
    if (quote.trim().length < 10) {
      return res.status(400).json({ message: "Your testimonial is a bit too short" });
    }

    // Upsert: resubmitting replaces the user's existing testimonial rather than
    // creating a second one (also enforced by the unique index as a backstop).
    // NOTE: approved defaults to true since there's no admin/moderation role in
    // this app yet. For a production deployment, you'd likely want new
    // submissions to default to `approved: false` and add a review step.
    const testimonial = await Testimonial.findOneAndUpdate(
      { user: req.user._id },
      { quote: quote.trim(), displayRole: displayRole.trim(), user: req.user._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ message: "Thank you for sharing your experience!", testimonial });
  } catch (error) {
    serverError(res, "Server error submitting testimonial", error);
  }
};

// @desc   Withdraw your own testimonial
// @route  DELETE /api/testimonials/mine
// @access Private
const deleteMyTestimonial = async (req, res) => {
  try {
    await Testimonial.findOneAndDelete({ user: req.user._id });
    res.status(200).json({ message: "Testimonial removed" });
  } catch (error) {
    serverError(res, "Server error removing testimonial", error);
  }
};

module.exports = { getTestimonials, getMyTestimonial, submitTestimonial, deleteMyTestimonial };
