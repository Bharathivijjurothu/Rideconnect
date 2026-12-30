# RideConnect

> **Share Routes. Share Costs. Travel Together.**

An intelligent, community-driven full-stack MERN carpooling platform with **route-segment matching**, **transparent distance-based fare sharing**, **smart alternative ride suggestions**, **trusted communities**, **real-time Socket.IO chat & live trip tracking**, **transparent reliability scoring**, and a **dedicated pastel-pink Women-Only Safe Travel experience** enforced securely at the backend authorization layer.

---

## Tech Stack

- **Frontend (`client/`)**: React 18, Vite, React Router DOM, Bootstrap 5, Custom CSS3 (`rideconnect.css`), Redux Toolkit, Axios, React Icons, Socket.IO Client, Google Maps JS API (with built-in Interactive Corridor Route Map fallback when no key is set).
- **Backend (`server/`)**: Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt.js, Socket.IO, Multer (segregated public vs private document storage), Nodemailer (with console preview fallback), Razorpay (with transparent sandbox fallback), Helmet & Rate Limiting.

---

## Brand & Visual System

- **Core Palette**: Ivory `#FAFAF6`, Emerald `#267A61`, Soft Mint `#DDF3E8`, Secondary Mint `#EAF6EF`, Accent Orange `#FF9B70`, White `#FFFFFF`, Charcoal `#252D2A`, Muted `#777F7B`, Borders `#E8EDE9`.
- **Dedicated Women-Only Theme** *(strictly scoped to women-only experiences)*: Pastel Pink `#E8A9C1`, Soft Pink `#F8DCE8`, Light Blush `#FFF5F8`, Deep Rose `#BD668A`, Pink Border `#F0C7D8`, Text `#49333D`.

---

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

*(On Windows PowerShell where script execution is restricted, use `npm.cmd run install:all` or run `npm.cmd install` inside `server/` and `client/`.)*

### 2. Configure Environment Variables

Copy both example env files:
- `server/.env.example` → `server/.env` (set `MONGODB_URI`, `JWT_SECRET`, and optional Google Maps / Razorpay / SMTP keys)
- `client/.env.example` → `client/.env` (optional `VITE_GOOGLE_MAPS_API_KEY` & `VITE_RAZORPAY_KEY_ID`)

### 3. Seed Realistic Corridor Data

```bash
npm run seed
```

Demo accounts (all use password `Password@123`):

| Role | Email | Notes |
|------|-------|-------|
| Verified Female Driver | `ananya@rideconnect.in` | Hosts Women-Only & NH-65 rides |
| Verified Male Driver | `vikram@rideconnect.in` | Hosts Hyderabad → Visakhapatnam & Bengaluru rides |
| EV Women-Only Driver | `priya@rideconnect.in` | Daily Kondapur → Gachibowli EV commute |
| Passenger | `rohan@rideconnect.in` | Booked on LB Nagar → Suryapet segment |
| Verified Female Passenger | `sneha@rideconnect.in` | Booked on Suryapet → Nandigama & Women-Only ride |
| Admin | `admin@rideconnect.in` | Trust & Safety / Verification Console |

### 4. Run Backend & Frontend

Terminal 1:
```bash
npm run dev:server
```

Terminal 2:
```bash
npm run dev:client
```

Open `http://localhost:5173`.

---

## Key Differentiating Architecture

- **Intelligent Route-Segment Matching** (`server/src/services/matchingService.js`): Matches passengers along real corridor stops & road polylines, enforces directional stop ordering, computes pickup/dropoff proximity, detour distance, additional time, overlap ratio, and match percentage.
- **Smart Alternative Ride Suggestions**: When no exact route match exists, surfaces real published rides with nearby pickup hubs, alternate times, or partial corridor overlap and clearly explains why each option fits.
- **Concurrency-Safe Segment Seat Allocation** (`server/src/services/seatService.js`): Tracks occupancy per atomic leg `[i, i+1]` with optimistic version locking on `Ride` so simultaneous overlapping bookings cannot exceed vehicle capacity.
- **Transparent Fare Sharing** (`server/src/services/fareService.js`): Splits estimated fuel & toll costs proportionally by passenger segment distance with zero hidden platform fees and solo cab savings benchmark.
- **Backend-Enforced Women-Only & Private Community Authorization**: Access to Women-Only rides/circles and private community rides/chats is strictly enforced in Express controllers & Socket.IO room authorization, never just frontend filtering.
- **Private Document Vault**: Verification documents (Driving Licence, RC, Insurance, Identity Proof) are stored outside `/uploads/public` and accessible only via authenticated admin/owner streams (`GET /api/users/:userId/documents/:docType`).
- **Transparent Reliability Score** (`server/src/services/reliabilityService.js`): Weighted 0–100 score across completion rate (30%), punctuality (25%), booking fulfilment (20%), and verified community ratings (25%), minus transparent cancellation/no-show penalties.
