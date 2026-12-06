# Sahulat - one app for everyday services

MERN + Socket.IO services platform (FemHack 2026, task MWAD-F). Customers book electricians, plumbers, tutors, appliance repair, health and bill services. Providers get live job alerts. Admins verify providers, run the marketplace and answer support chats.

## Features (mapped to the task paper)

| Core task | Where |
|---|---|
| 1. Auth + RBAC (JWT, bcrypt, Customer/Provider/Admin, admin invite code, role + ownership middleware) | `server/src/middleware/auth.js`, `routes/*` |
| 2. Provider management (Multer upload, admin verify/reject, Verified badge) | `routes/providers.js`, `utils/upload.js` |
| 3. Booking lifecycle (SH-2026-0001 numbers, 6 statuses, immutable history) | `routes/bookings.js`, `models/Booking.js` |
| 4. Socket.IO (JWT sockets, live status, job alerts, stored notifications, unread count, mark read) | `server/src/server.js`, `routes/notifications.js` |
| 5. Wallet payment with idempotency + receipt page | `routes/payments.js`, `client/src/pages/Receipt.jsx` |
| 6. Admin dashboard (status/category/area, revenue, search + filters) | `routes/admin.js`, `AdminDashboard.jsx` |
| Stretch: QR receipt + public tracking, reviews + rating average, CSV export | done |
| Extra: support chat box (customer/provider -> admin customer service) | `routes/chat.js`, `ChatWidget.jsx` |

Not done (be honest in your viva): provider availability calendar, PDF export.

## Demo logins (after `npm run seed`, password `password123`)

- Admin: `admin@sahulat.pk`
- Customer: `customer@sahulat.pk`
- Provider (verified electrician): `provider@sahulat.pk`
- Provider (pending verification): `provider3@sahulat.pk`
- Admin sign-up invite code: value of `ADMIN_INVITE_CODE` in `server/.env`

## Run locally

Requirements: Node 18+, a free MongoDB Atlas cluster.

```bash
# 1) Server
cd server
cp .env.example .env        # fill MONGO_URI and JWT_SECRET
npm install
npm run seed                # creates demo users, services, bookings
npm run dev                 # http://localhost:5000

# 2) Client (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### MongoDB Atlas setup (avoids the most common connection error)
1. Create a free cluster at mongodb.com/atlas, then Database Access -> add a user and password.
2. Network Access -> Add IP Address -> **Allow access from anywhere (0.0.0.0/0)**. Without this, Vercel/Render cannot connect.
3. Connect -> Drivers -> copy the connection string into `MONGO_URI`. Put `/sahulat` before the `?`. If the password has special characters, URL-encode them.

## Deploy (recommended: client on Vercel, API on Render)

**Why two hosts:** Vercel runs serverless functions and does not support WebSocket servers, so Socket.IO cannot run there. Render's free web service can. If you deploy the API on Vercel as well, everything still works, but live updates fall back to polling every 8 seconds instead of instant sockets.

### A) API on Render (full real-time)
1. Push this repo to GitHub.
2. Render -> New Web Service -> select repo -> Root Directory `server`.
3. Build command `npm install`, start command `npm start`.
4. Environment variables: `MONGO_URI`, `JWT_SECRET`, `ADMIN_INVITE_CODE`, `CLIENT_URL` (your Vercel URL, add after step B), optional Cloudinary keys.
5. After deploy, open `https://<your-api>.onrender.com/api/health`. It must return `{"status":"ok"}`.
6. Seed once from your computer: put the production `MONGO_URI` in `server/.env` and run `npm run seed`.

### B) Client on Vercel
1. Vercel -> New Project -> select repo -> Root Directory `client` (framework: Vite).
2. Environment variables:
   - `VITE_API_URL` = `https://<your-api>.onrender.com`
   - `VITE_SOCKET_URL` = `https://<your-api>.onrender.com`
3. Deploy. `client/vercel.json` already rewrites all routes to `index.html`, so page refresh works.
4. Go back to Render and set `CLIENT_URL` to the Vercel URL (comma separated if several), then redeploy.

### C) API on Vercel too (simple, polling instead of sockets)
Create a second Vercel project with Root Directory `server` (it has `api/index.js` and `vercel.json`). Add the same env vars. In the client set `VITE_API_URL` to that URL and leave `VITE_SOCKET_URL` empty.

Render free services sleep after inactivity; the first request can take about 30 seconds.

## Uploads
If Cloudinary keys are set, documents go to Cloudinary. Without keys they are saved in `server/uploads` locally, or (on Vercel) stored as small data URLs so uploads never crash. Use Cloudinary for production.

## Architecture

```mermaid
flowchart LR
  subgraph Client[React + Vite + Tailwind - Vercel]
    UI[Pages: Home, Services, Dashboards, Receipt, Track]
    CW[Chat widget]
  end
  UI -- REST + JWT via Axios --> API
  CW -- REST --> API
  UI -- Socket.IO JWT --> IO
  subgraph Server[Node + Express - Render]
    API[REST API + RBAC middleware]
    IO[Socket.IO server]
    API --> IO
  end
  API --> DB[(MongoDB Atlas)]
  API -- Multer --> ST[(Cloudinary storage)]
```

## Security notes
- Passwords hashed with bcrypt; JWT checked on every protected route; the user is re-loaded from the DB each request.
- Role middleware (`restrict`) plus ownership checks inside each route (a customer can only read their own bookings, receipts and notifications).
- Booking history is append-only: Mongoose hooks reject any update touching `history`.
- Payments: unique index on `idempotencyKey` and on `booking`, atomic wallet debit (`$gte` check), automatic refund if a duplicate race loses.
- Job acceptance is an atomic claim so two providers cannot take the same job.

## AI tools declaration
This project was generated with the help of Claude (Anthropic). Under the FemHack rules you must declare this here and **be able to explain every line**. Read through the code before the viva.

## Known limitations
- Wallet money is simulated; no real payment gateway.
- Socket.IO needs a long-running host (Render/Railway); on Vercel it falls back to polling.
- No provider availability calendar and no PDF export (receipt uses browser Print / Save as PDF).
