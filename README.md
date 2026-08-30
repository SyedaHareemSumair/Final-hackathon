# SupportFlow

Full-stack now: React + Vite frontend, Node/Express + MongoDB + Socket.IO
backend. Customer submits a complaint → AI triages it → admin (agent)
reviews, approves/rejects, works it, and resolves it — all synced live
between browsers, with a real email sent to the admin on every new ticket.

## Run it (two terminals)

**Terminal 1 — backend**
```bash
cd backend
npm install
cp .env.example .env   # then fill in YOUR values — see backend/README.md
npm run dev
```

**Terminal 2 — frontend**
```bash
npm install
npm run dev
```

Open the printed localhost URL (usually `http://localhost:5173`). Create
one account as **Support Agent** (this is the admin) and one as
**Customer** — use two different browsers or one normal + one incognito
window, since each keeps its own login.

Full setup detail, including common MongoDB Atlas connection problems, is
in **`backend/README.md`**.

## What's implemented

**Customer**
- Sign up / log in with a real account (name, email, password)
- Submit a complaint (subject + description) — AI (or fallback rules)
  suggests category, priority, and a summary for the admin to review
- See their own complaints and a status tracker: New → Assigned →
  In Progress → Resolved (or Rejected)
- Message the admin once it's Assigned or In Progress
- Send a quick "I'm satisfied" reply
- **Cancel/delete their own complaint** at any point before it's
  Resolved — it disappears from the admin's list too, in real time

**Admin (agent)**
- Sees every complaint as it comes in (real-time, no refresh needed)
- Reviews the AI's category/priority suggestion, edits if needed, and
  **Approves** (assigns to self) or **Rejects** with a reason
- Explicitly moves a ticket to **In Progress**
- Replies to the customer
- **Resolves** with a required resolution note, or **Reopens** a
  resolved/rejected ticket
- Dashboard stats from real data

**Infrastructure**
- MongoDB stores users and tickets
- Socket.IO pushes `ticket:created` / `ticket:updated` / `ticket:deleted`
  to every connected browser
- AI triage and the AI API key live only on the backend
  (`backend/src/utils/aiTriage.js`) — never exposed to the frontend
- Real email to the admin on every new ticket via Nodemailer
  (`backend/src/utils/mailer.js`)

## What's intentionally left out

Multi-agent assignment/routing, GraphQL, Docker/CI, and file attachments —
all listed as optional/bonus in the original brief.
