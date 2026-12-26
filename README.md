# MediNova — Telehealth & Specialist Booking (Client)

**MediNova** is a full-stack telehealth and specialist care platform designed for patients, BMDC-verified doctors, and platform administrators across Bangladesh. This repository contains the responsive React frontend deployed on Vercel.

## Live Links
- **Web App:** https://medi-nova-client-1x5n.vercel.app
- **Patient Portal:** https://medi-nova-client-1x5n.vercel.app/login
- **Doctor Portal:** https://medi-nova-client-1x5n.vercel.app/doctor/login
- **Admin Portal:** https://medi-nova-client-1x5n.vercel.app/admin/login
- **Backend API Repository:** https://github.com/Mohammad-Arifain-200/MediNova-Server
- **Admin Email: admin@caresync.com
- **Admin Password: Admin@1234

## Key Features
- **Specialist Directory & Smart Search:** Browse 80+ specialists across 18 medical departments and 12 cities with filters for Online Video and In-Person chamber slots.
- **Role-Based Isolated Portals:**
  - **Patient Portal (`/login` → `/patient`):** Appointment booking, live payment countdown, prescriptions, lab reports, daily vitals tracking, saved doctors, WhatsApp/email reminders, and refund claims.
  - **Doctor Console (`/doctor/login` → `/doctor`):** Dedicated workspace for slot management, online video queue, patient prescriptions, credential & document verification, and earnings analytics.
  - **Admin Console (`/admin/login` → `/admin`):** Doctor application approval, department CRUD, user management, payment audit, ticket resolution, and platform analytics.
- **Bilingual AI Health Assistant (Bangla / Banglish ↔ English):**
  - Automatically detects whether the user speaks or types in Bangla, Banglish, or English and replies (plus voice output on mic input) in the matching language.
  - Supports guided and one-shot voice/chat appointment booking with an instant 2-hour unpaid auto-cancellation notice and receipt card.
- **Real-Time Live Sync:** Instant cross-portal updates using Server-Sent Events (SSE) with automatic polling fallback.
- **Secure Auth & Payments:** Email/Password + Google OAuth sign-in, Stripe and local payment methods (bKash, Nagad, Rocket, Bank Card), and dark/light theme support.

## Tech Stack
- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + Manrope / Plus Jakarta Sans
- **Icons:** Lucide React
- **Deployment:** Vercel (SPA clean path routing via `vercel.json`)

## Local Setup
```bash
git clone https://github.com/Mohammad-Arifain-200/MediNova-Client-.git
cd MediNova-Client-
npm install
```

Create a `.env` file based on `.env.example`:
```env
VITE_API_BASE_URL=https://medi-nova-server-mgo2.vercel.app
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

Run locally:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

## Routing (`vercel.json`)
Clean SPA paths (`/login`, `/doctor/login`, `/admin/login`, `/patient`, `/doctor`, `/admin`, `/specialists`, `/departments`, `/assistant`) are rewritten to `/index.html` while keeping `/api/*` isolated.

## License
© 2026 MediNova. All rights reserved.
