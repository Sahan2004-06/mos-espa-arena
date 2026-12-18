// app.js: BUILDS the API and hands it over. It never calls listen().
// On your laptop, server.js imports this file and calls listen().
// On Vercel, Vercel imports this file itself (export default app). server.js never runs there.
import express from "express";
import cors from "cors";
import { config } from "./config/env.js";
import { logger } from "./middleware/logger.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import racesRouter from "./routes/races.js";
import racersRouter from "./routes/racers.js";
import betsRouter from "./routes/bets.js";

const app = express();

// 1. Log every request (first, so the CORS preflight OPTIONS requests show up too).
app.use(logger);

// 2. CORS: the guest list. Only these websites may read our responses from a browser.
//    No wildcard: the list comes from CORS_ORIGINS (the live site + localhost for development).
app.use(
  cors({
    origin: config.corsOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 3. Turn JSON request bodies into req.body.
app.use(express.json());

// 4. Routes.
app.get("/", (req, res) => {
  res.json({
    name: "Mos Espa Grand Arena API",
    message: "Place your bets. Watto is watching.",
    tryThese: ["/api/health", "/api/races", "/api/races/1", "/api/races/1/board", "/api/racers"],
  });
});

// The health check. Open it first after EVERY deploy. Settings and missing NAMES, never values.
app.get("/api/health", (req, res) => {
  res.json({
    status: config.missing.length === 0 ? "ok" : "missing environment variables",
    missing: config.missing,
    runningOn: req.app.locals.startedBy === "server.js" ? "your laptop" : "vercel",
    corsOrigins: config.corsOrigins,
    time: new Date().toISOString(),
  });
});

app.use("/api/races", racesRouter);
app.use("/api/racers", racersRouter);
app.use("/api/bets", betsRouter);

// 5. Nothing matched -> 404.  6. Something threw -> one JSON error shape.
app.use(notFound);
app.use(errorHandler);

export default app;
