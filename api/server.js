// server.js: STARTS the API on your laptop. The only file that calls listen().
// Run it with: npm run dev     (Vercel never runs this file; it imports app.js directly.)
import app from "./app.js";
import { config } from "./config/env.js";

app.locals.startedBy = "server.js"; // lets /api/health tell your laptop apart from Vercel

app.listen(config.port, (error) => {
  if (error) {
    console.error(`Could not start on port ${config.port}: ${error.code ?? error.message}`);
    process.exit(1);
  }
  console.log(`Mos Espa Grand Arena API on http://localhost:${config.port}`);
  console.log(`CORS allows: ${config.corsOrigins.join(", ")}`);
  if (config.missing.length) console.warn(`Missing: ${config.missing.join(", ")} (see .env.example)`);
});
