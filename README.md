# Mos Espa Grand Arena

A podracing betting hall for CSC 436 Project 5 (Full-Stack Integration). Browse races, lineups and pilots, read Watto's odds, register your own pilot, and bet pretend Republic credits on who finishes 1st, 2nd, 3rd or last.

- **Live site:** https://YOUR-SITE.vercel.app  <!-- replace after the first deploy -->
- **Live API:** https://YOUR-API.vercel.app  <!-- replace after the first deploy -->
- **Health check:** https://YOUR-API.vercel.app/api/health
- **Track:** A (Row Level Security)

> Republic credits are pretend. No real money is involved anywhere in this project.

## What is public and what is private

| Data | Read | Change |
|------|------|--------|
| Races, tracks | Public | Nobody through the API (seeded in SQL) |
| Pilots (`racers`) and lineups (`race_entries`) | Public | Only the pilot's owner, only while the race is open |
| Bets | **Private: only the owner** | Only the owner, only while the race is open |
| Betting board (`race_board`) | Public **totals** per pilot | Nobody |

The board shows the total pot, each pilot's total, the split by finishing position, the most-backed pilot and the biggest single stake. It never shows who placed a bet or how many people bet. If only one person has bet on a pilot, that pilot's total equals their stake, but their identity stays hidden.

**Payouts (displayed estimate):** winners split the whole pool for their finishing position in proportion to their stake (a parimutuel pool). The site shows each bet's current share of its pool; races are not run or paid out in this version.

## Structure

```
api/    Express 5 API (deployed as its own Vercel project)
  app.js                  builds the app: logger -> CORS allow list -> JSON -> routes -> 404 -> error handler
  server.js               starts it on your laptop (Vercel never runs this)
  config/env.js           the only file that reads process.env
  lib/supabase.js         admin client (verifies tokens), public client, per-request user client
  lib/validate.js         body / id checks -> 400 with details
  middleware/requireUser.js   the bouncer: Bearer token -> req.user + req.db, or 401
  middleware/errors.js    notFound + the one JSON error handler (maps Postgres codes)
  routes/races.js         races, lineups, Watto's odds, the public board, entering/withdrawing pilots
  routes/racers.js        pilots: public list, my pilots, register / edit / retire
  routes/bets.js          private bets: mine, place, change, cancel
  services/odds.js        Watto's Odds (wins and races flown -> win chance)
  supabase/schema.sql     tables, RLS policies, grants, race_board() function
  supabase/seed.sql       tracks, races, legendary pilots, lineups
  requests.http           every endpoint (VS Code REST Client)
  attacker-test.http      the attacks that must fail
site/   React + Vite site (deployed as its own Vercel project)
  src/lib/supabase.js     sign up / log in / log out (publishable key only)
  src/lib/api.js          the only file that knows the API address; sends the Bearer token
  src/auth/AuthContext.jsx   getSession() on load + onAuthStateChange()
  src/components/RequireLogin.jsx   message for visitors on login-only pages
  src/pages/              Home, Race, Pilots, Login, Hangar (my pilots), MyBets
```

The API grew out of my Project 4 API (Latverian Hub): same Express 5 setup, the same `HttpError` class and the same single error handler, the same Supabase + Vercel deploy. The petitions resource was replaced with races, pilots and bets.

## How auth works

1. **Password:** the site calls `supabase.auth.signInWithPassword()` with the publishable key. Supabase checks the password and returns a session with an access token (a JWT that lasts about an hour). `getSession()` restores it after a refresh; `onAuthStateChange()` keeps React in sync.
2. **Token:** every request from `src/lib/api.js` sends `Authorization: Bearer <token>`.
3. **Who checks it (the bouncer):** `requireUser` asks Supabase `auth.getUser(token)` with the secret key. No token or a made-up token -> **401**. A real token -> `req.user` and `req.db`.
4. **Enforcement:** `req.db` is a Supabase client made with the **publishable key plus the user's token**, so the database sees the request as that user. RLS policies (`user_id = auth.uid()`) decide what they can read and change. The API also stamps `user_id` from `req.user.id`, never from the body, and rejects bodies that contain `user_id`, `wins` or `races_run`.
5. **Someone else's row:** RLS hides it, so the update/delete touches 0 rows and the API answers **404**. The row is unchanged.

Column-level grants stop a player from setting `wins` on their own pilot or moving a bet to another user, even through Supabase's own data API (the side door).

## Run locally

Needs Node 20+.

**Database (once):** Supabase dashboard -> SQL Editor -> run `api/supabase/schema.sql`, then `api/supabase/seed.sql`. In Authentication -> Sign In / Providers, turn **Confirm email** off (as in Week 12).

**API**

```bash
cd api
npm install
cp .env.example .env     # fill in the values
npm run dev              # http://localhost:3000/api/health
```

**Site**

```bash
cd site
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # http://localhost:5173
```

## Environment variables (names only)

| Vercel project | Variable | Public? |
|---|---|---|
| Site | `VITE_API_URL` (no slash at the end) | Public (built into the JavaScript) |
| Site | `VITE_SUPABASE_URL` | Public |
| Site | `VITE_SUPABASE_PUBLISHABLE_KEY` | Public by design |
| API | `SUPABASE_URL` | Public |
| API | `SUPABASE_SECRET_KEY` | **Secret.** Only on the API, never in a `VITE_` variable or the repo |
| API | `SUPABASE_PUBLISHABLE_KEY` | Public (Track A: the per-request user client) |
| API | `CORS_ORIGINS` (live site + `http://localhost:5173`, comma separated, no slash) | Public |

## CORS

`app.js` uses `cors({ origin: config.corsOrigins })`. Only origins in `CORS_ORIGINS` get an `Access-Control-Allow-Origin` header back, so a browser on any other website cannot read the API's responses. No wildcard. Allowed methods: GET, POST, PATCH, DELETE; allowed headers: `Content-Type`, `Authorization`. After changing `CORS_ORIGINS`, redeploy the **API**.

## API endpoints

| Method | Path | Login | Success | Errors |
|---|---|---|---|---|
| GET | `/api/health` | no | 200 | |
| GET | `/api/races` | no | 200 | |
| GET | `/api/races/:id` | no | 200 race + track + lineup + Watto's odds | 400, 404 |
| GET | `/api/races/:id/board` | no | 200 public totals | 400, 404 |
| POST | `/api/races/:id/entries` `{ racer_id }` | yes | 201 | 400, 401, 403, 404, 409 |
| DELETE | `/api/races/:id/entries/:racerId` | yes | 204 | 400, 401, 404, 409 |
| GET | `/api/racers` | no | 200 | |
| GET | `/api/racers/mine` | yes | 200 | 401 |
| POST | `/api/racers` `{ pilot_name, species, pod_name, engine }` | yes | 201 | 400, 401 |
| PATCH | `/api/racers/:id` | yes | 200 | 400, 401, 404 |
| DELETE | `/api/racers/:id` | yes | 204 | 400, 401, 404, 409 |
| GET | `/api/bets/mine` | yes | 200 | 401 |
| POST | `/api/bets` `{ race_id, racer_id, position, amount }` | yes | 201 | 400, 401, 404, 409 |
| PATCH | `/api/bets/:id` `{ racer_id?, position?, amount? }` | yes | 200 | 400, 401, 404 |
| DELETE | `/api/bets/:id` | yes | 204 | 400, 401, 404 |

`position` is `first`, `second`, `third` or `last`. `amount` is 1 to 100,000,000 credits. Errors are always `{ "error": "...", "details": [...] }`.

## Deploy (from the terminal, as in Week 12)

```bash
cd api  && npx vercel --prod    # then add the API variables on vercel.com, then run it again
cd site && npx vercel --prod    # then add the site variables on vercel.com, then run it again
```

Deploy, set variables, redeploy. A push to GitHub does not update the live app; only a deploy does.

## Tier

Gold target: auth on the live site, bouncer + owner stamping, both ends live, RLS on every table, with a select, insert, update and delete policy on each table players write to (`racers`, `race_entries`, `bets`), and the attacker test failing every attack. Bonus: the **My bets** and **My hangar** views.
