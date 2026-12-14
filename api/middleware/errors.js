// middleware/errors.js: the ONE place errors become responses.
import { HttpError } from "../lib/httpError.js";

// Runs for any URL that no route matched.
export function notFound(req, res, next) {
  next(new HttpError(404, `Route ${req.method} ${req.originalUrl} does not exist in Mos Espa`));
}

// Postgres error codes we expect, translated into honest HTTP answers.
const DB_ERRORS = {
  "23503": [409, "That pilot is not in this race, or bets are still riding on them"], // foreign key
  "23505": [409, "That already exists"], // unique
  "23514": [400, "A value is out of range"], // check constraint
  "42501": [403, "Not allowed: that is not yours, or betting is closed"], // RLS / missing privilege
};

// Express knows this is an error handler because it takes FOUR arguments.
// In Express 5, an error thrown inside an async route lands here automatically.
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details && { details: err.details }) });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON" });
  }
  if (err?.code && DB_ERRORS[err.code]) {
    const [status, message] = DB_ERRORS[err.code];
    return res.status(status).json({ error: message });
  }
  // Anything else is a bug or an outage: log the details, hide them from the client.
  console.error(err);
  return res.status(500).json({ error: "Internal server error. Watto is looking into it." });
}
