// lib/validate.js: check everything that comes in BEFORE it gets near the database.
// Each function returns clean data or throws HttpError(400) with a list of problems.
import { HttpError } from "./httpError.js";

export const POSITIONS = ["first", "second", "third", "last"];
const MAX_BET = 100_000_000;

export function parseId(raw, label = "id") {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, `${label} must be a positive integer`);
  return id;
}

function isObject(body) {
  return body !== null && typeof body === "object" && !Array.isArray(body);
}

function text(body, field, max, problems, required) {
  const value = body[field];
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || value.trim() === "" || value.trim().length > max) {
    problems.push(`"${field}" must be a non-empty string of at most ${max} characters`);
    return undefined;
  }
  return value.trim();
}

// Pilot registration. Note what is NOT accepted: user_id, wins, races_run.
// The owner comes from the verified token; the record starts at 0 wins.
const PILOT_FIELDS = { pilot_name: 60, species: 40, pod_name: 60, engine: 60 };

export function validatePilot(body, { partial = false } = {}) {
  if (!isObject(body)) throw new HttpError(400, "Body must be a JSON object");
  const problems = [];
  const pilot = {};
  for (const [field, max] of Object.entries(PILOT_FIELDS)) {
    const value = text(body, field, max, problems, !partial);
    if (value !== undefined) pilot[field] = value;
  }
  const unknown = Object.keys(body).filter((key) => !(key in PILOT_FIELDS));
  if (unknown.length) problems.push(`Not allowed: ${unknown.join(", ")}`);
  if (partial && Object.keys(pilot).length === 0 && problems.length === 0) problems.push("Send at least one field to change");
  if (problems.length) throw new HttpError(400, "Invalid pilot", problems);
  return pilot;
}

// A bet: one racer, one finishing position, one stake. user_id is never read from the body.
export function validateBet(body, { partial = false } = {}) {
  if (!isObject(body)) throw new HttpError(400, "Body must be a JSON object");
  const problems = [];
  const bet = {};
  const allowed = partial ? ["racer_id", "position", "amount"] : ["race_id", "racer_id", "position", "amount"];

  for (const field of ["race_id", "racer_id"]) {
    if (!allowed.includes(field) || (partial && body[field] === undefined)) continue;
    if (!Number.isInteger(body[field]) || body[field] <= 0) problems.push(`"${field}" must be a positive integer`);
    else bet[field] = body[field];
  }
  if (!(partial && body.position === undefined)) {
    if (!POSITIONS.includes(body.position)) problems.push(`"position" must be one of: ${POSITIONS.join(", ")}`);
    else bet.position = body.position;
  }
  if (!(partial && body.amount === undefined)) {
    if (!Number.isInteger(body.amount) || body.amount < 1 || body.amount > MAX_BET) {
      problems.push(`"amount" must be a whole number of credits from 1 to ${MAX_BET.toLocaleString("en-US")}`);
    } else bet.amount = body.amount;
  }
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
  if (unknown.length) problems.push(`Not allowed: ${unknown.join(", ")}`);
  if (partial && Object.keys(bet).length === 0 && problems.length === 0) problems.push("Send at least one field to change");
  if (problems.length) throw new HttpError(400, "Invalid bet", problems);
  return bet;
}
