const rateLimit = require("express-rate-limit");

// Strict limiter for auth endpoints — the classic brute-force / credential-stuffing target.
// 10 attempts per 15 minutes per IP is generous for a real user, tight for an attacker script.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many attempts. Please try again in a few minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Moderate limiter for applying to jobs — prevents a script from mass-applying
// or hammering the duplicate-check/file-upload path.
const applyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: "Too many applications submitted. Please slow down." },
  standardHeaders: true,
  legacyHeaders: false,
});

// General baseline for the rest of the API — loose enough not to bother real usage,
// tight enough to blunt basic scraping/DoS attempts.
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { message: "Too many requests. Please try again shortly." },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter, applyLimiter, generalLimiter };
