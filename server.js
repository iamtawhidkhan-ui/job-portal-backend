const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const helmet = require("helmet");
const connectDB = require("./config/db");
const { generalLimiter } = require("./middleware/rateLimiters");

dotenv.config();

// Fail fast and loud if critical secrets are missing — better to crash at boot
// with a clear message than to silently error on every login/register attempt
// once real traffic arrives.
if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not set. Refusing to start without it.");
  process.exit(1);
}

const app = express();

// Security headers (sensible defaults for an API — no HTML templates to worry about).
// crossOriginResourcePolicy is relaxed to "cross-origin" because the frontend runs on
// a different origin (e.g. Vercel) than this API, and needs to load uploaded images/CVs
// from /uploads directly — helmet's default "same-origin" would silently block that.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS: restrict to the configured frontend origin in production. Falls back to
// allowing all origins only when CLIENT_URL isn't set, so local dev keeps working
// without extra config — but you should set CLIENT_URL before deploying.
// No `credentials: true` here — this app authenticates via a Bearer token in the
// Authorization header, not cookies, so credentialed CORS isn't needed. It would
// also conflict with the wildcard origin fallback (browsers reject that combination).
app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Baseline rate limiting across the whole API (tighter limits are applied
// per-route for auth and job applications — see routes/authRoutes.js and
// routes/applicationRoutes.js).
app.use("/api", generalLimiter);

// Defensive: express.json()/urlencoded() leave req.body as `undefined` (not {})
// when a request has no matching Content-Type — e.g. a bodyless POST. Defaulting
// it here means every controller can safely do req.body.whatever without a
// separate undefined-check, instead of that bug surfacing route by route.
app.use((req, res, next) => {
  if (!req.body) req.body = {};
  next();
});

// Serve uploaded application files (CVs, etc.) statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health check route (verifies server boots correctly)
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "OK", message: "Job Portal API is running" });
});

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/jobs", require("./routes/jobRoutes"));
app.use("/api/applications", require("./routes/applicationRoutes"));
app.use("/api/saved-jobs", require("./routes/savedJobRoutes"));
app.use("/api/testimonials", require("./routes/testimonialRoutes"));
app.use("/api/companies", require("./routes/companyRoutes"));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);

  // Multer-specific errors (file too large, wrong field, etc.)
  if (err.name === "MulterError") {
    const messages = {
      LIMIT_FILE_SIZE: "File is too large. Maximum size is 5MB.",
    };
    return res.status(400).json({ message: messages[err.code] || `Upload error: ${err.message}` });
  }
  // File type rejected by our custom fileFilter in middleware/upload.js
  if (err.message === "Only PDF, DOC, or DOCX files are allowed") {
    return res.status(400).json({ message: err.message });
  }

  // Don't leak internal error details (stack traces, DB structure, etc.) to
  // clients in production — only the intentional `message` set by controllers
  // is safe to expose; anything else falls back to a generic message.
  const isProd = process.env.NODE_ENV === "production";
  res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
    ...(isProd ? {} : { stack: err.stack }),
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (process.env.MONGO_URI) {
    await connectDB();
  } else {
    console.warn("MONGO_URI not set — starting server without DB connection (dev/test mode).");
  }
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
