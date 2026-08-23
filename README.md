# Bangalore Pincode Explorer — Full Stack

A full-stack web app for looking up Bengaluru (Bangalore) postal codes by area name or code, with
a real database, a REST API, and a persisted "favorites" board.

## Stack

- **Backend:** Node.js + [Express](https://expressjs.com/)
- **Database:** SQLite, via Node's built-in [`node:sqlite`](https://nodejs.org/api/sqlite.html) module —
  no native build step, no separate DB server to install. Requires **Node 22.5+**.
- **Frontend:** Plain HTML/CSS/JS served as static files by Express (no build step, no framework
  dependency). Talks to the backend only through the REST API below.

## Project structure

```
bangalore-pincode-explorer/
├── package.json
├── server/
│   ├── index.js              # Express app entry point
│   ├── db.js                 # opens SQLite file, creates schema, seeds on first run
│   ├── data/
│   │   └── pincodes.seed.json  # seed dataset (code, areas[], zone)
│   ├── routes/
│   │   └── pincodes.js       # REST API routes
│   └── pincodes.db           # created automatically on first run (gitignored)
└── public/                   # static frontend
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

## Getting started

```bash
npm install
npm start
```

Then open **http://localhost:3000**.

On first run, `server/db.js` creates `server/pincodes.db` and seeds it from
`server/data/pincodes.seed.json` (~72 localities across Central, North, South, East, and West
Bengaluru). Delete `server/pincodes.db` any time to reset and reseed.

Use `npm run dev` instead of `npm start` to auto-restart the server on file changes.

## REST API

| Method | Route                          | Description                                              |
|--------|---------------------------------|------------------------------------------------------------|
| GET    | `/api/zones`                   | List zones with a count of localities in each             |
| GET    | `/api/pincodes`                | List pincodes. Query params: `search`, `zone`, `favoritesOnly` |
| GET    | `/api/pincodes/:code`          | Look up a single pincode                                   |
| POST   | `/api/favorites/:code`         | Mark a pincode as a favorite                                |
| DELETE | `/api/favorites/:code`         | Remove a pincode from favorites                             |

Examples:

```bash
curl "http://localhost:3000/api/pincodes?search=koramangala"
curl "http://localhost:3000/api/pincodes?zone=east&favoritesOnly=true"
curl -X POST "http://localhost:3000/api/favorites/560066"
```

## Database schema

```sql
CREATE TABLE pincodes (
  code TEXT PRIMARY KEY,
  areas TEXT NOT NULL,   -- JSON-encoded array of area names
  zone  TEXT NOT NULL    -- central | north | south | east | west
);

CREATE TABLE favorites (
  code TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (code) REFERENCES pincodes(code) ON DELETE CASCADE
);
```

## Notes on the data

Pincode-to-area mappings are compiled from public directories for quick reference. A handful of
boundary localities do get remapped by India Post over time — verify anything official against
[indiapost.gov.in](https://www.indiapost.gov.in). To add or correct entries, edit
`server/data/pincodes.seed.json` and delete `server/pincodes.db` to reseed.

## Extending this

- **Add auth:** favorites are currently global (single-user/local). To support multiple users,
  add a `user_id` column to `favorites` and wire up sessions.
- **Swap the database:** `server/db.js` is the only file that talks to SQLite — swap it for
  Postgres/MySQL by replacing that module and keeping the same exported query shape.
- **Deploy:** `npm start` runs a normal Node HTTP server, so this deploys as-is to Render,
  Railway, Fly.io, a VPS, etc. Just make sure the host runs Node 22.5+.
