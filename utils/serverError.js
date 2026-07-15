// Sends a 500 response with a safe, intentional message. The underlying error's
// `.message` (which can contain internal details — file paths, DB structure,
// library internals) is only included outside production, for local debugging.
function serverError(res, message, error) {
  const isProd = process.env.NODE_ENV === "production";
  return res.status(500).json({
    message,
    ...(isProd ? {} : { error: error?.message }),
  });
}

module.exports = serverError;
