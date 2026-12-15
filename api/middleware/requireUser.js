// middleware/requireUser.js: THE BOUNCER.
// Runs before every protected route. No valid token, no entry.
//
//   Authorization: Bearer <token>   ->  req.user (who), req.db (a client that acts as them)
//   missing header / made-up token  ->  401, never a 2xx and never a 500
import { HttpError } from "../lib/httpError.js";
import { adminClient, userClient } from "../lib/supabase.js";

export async function requireUser(req, res, next) {
  const header = req.get("Authorization") ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Log in first: missing Authorization: Bearer <token>");
  }

  // Ask Supabase whose token this is. A fake, expired or tampered token comes back with an error.
  const { data, error } = await adminClient().auth.getUser(token);
  if (error || !data?.user) {
    throw new HttpError(401, "Invalid or expired token. Log in again.");
  }

  req.user = { id: data.user.id, email: data.user.email };
  req.db = userClient(token);
  next();
}
