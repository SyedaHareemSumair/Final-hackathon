# SupportFlow Backend

Real Node/Express + MongoDB + Socket.IO backend. No more localStorage —
all data lives in MongoDB now.

## Setup

```bash
cd backend
npm install
cp .env.example .env
```

Then open `.env` and fill in **your own** values — see the comments inside
that file for exactly where to get each one (MongoDB Atlas, Gmail app
password, etc.). Nothing will start until `MONGO_URI` is a real, working
connection string.

```bash
npm run dev
```

You should see:
```
MongoDB connected
SupportFlow API running on http://localhost:5000
```

Frontend already points at `http://localhost:5000/api` in
`src/utils/api.js` — change that line if you deploy the backend elsewhere.

## MongoDB Atlas — common problems (read this before asking "why won't it connect")

1. **"MongoServerError: bad auth"** — your username/password in
   `MONGO_URI` is wrong, or you didn't URL-encode special characters in
   the password (e.g. `@` becomes `%40`, `#` becomes `%23`). Easiest fix:
   set a password with only letters and numbers, no symbols.

2. **"connection timed out" / "IP not whitelisted"** — in Atlas, go to
   **Network Access** → **Add IP Address** → for testing, choose
   **Allow Access from Anywhere** (`0.0.0.0/0`). Tighten this later for
   production.

3. **Forgot to create a database user** — Atlas cluster ≠ database user.
   Go to **Database Access** → **Add New Database User**, give it a
   username/password, and use *that* in the connection string (not your
   Atlas login email/password).

4. **`<password>` / `<username>` left as literal text in the URI** — Atlas
   gives you a template string with `<username>` and `<password>`
   placeholders. Replace them, don't leave the angle brackets in.

5. **Using a local MongoDB instead of Atlas** — that's fine too, just set
   `MONGO_URI=mongodb://localhost:27017/supportflow` and make sure
   `mongod` is actually running on your machine.

## What each business rule maps to

| Rule | Where |
|---|---|
| Customers see only their own tickets | `GET /api/tickets` filters by `req.user.id` |
| Agent approves → Assigned | `PATCH /:id/assign` |
| Admin sets In Progress | `PATCH /:id/in-progress` |
| Resolve needs a note | `PATCH /:id/resolve` |
| Reject needs a reason | `PATCH /:id/reject` |
| Customer cancels own complaint (and it vanishes for admin too) | `DELETE /:id` + `io.emit('ticket:deleted', ...)` |
| Real-time sync | every route emits a socket event; frontend listens in `AppContext.jsx` |
| AI key never exposed to frontend | triage runs in `src/utils/aiTriage.js`, called only from the backend route |
