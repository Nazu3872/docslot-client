# DocSlot — Client (Web App)

DocSlot is a doctor appointment booking platform where **patients** find a doctor, book a real free time slot and pay online, **doctors** confirm and complete their visits, and **admins** manage users, doctors, appointments and every payment from one place.

This repository is the **frontend**: a Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 application with three private workspaces (patient, doctor, admin), a public doctor directory, Google sign-in and a Stripe Checkout booking flow.

| | Link |
|---|---|
| **Live client** | https://docslot-client.vercel.app |
| **Live API** | https://docslot-server.vercel.app |
| **API health** | https://docslot-server.vercel.app/api/health |
| **Client repository** | https://github.com/Nazu3872/docslot-client |
| **Server repository** | https://github.com/Nazu3872/docslot-server |

> If a page looks stale after a new deployment, press **Ctrl + F5** (hard refresh) once.

---

## The problem

Booking a doctor usually means calling a chamber, waiting on hold, and hoping the time slot is still free. Two patients get told the same slot, there is no record of who paid what, and the doctor has no simple way to confirm or decline a visit. DocSlot replaces that with one shared record and three calm, focused workspaces:

- **Patients** see real, live availability, pay securely on Stripe Checkout and track every visit and payment in one timeline.
- **Doctors** see only their own schedule and move each visit through a clear status flow.
- **Admins** see the whole platform — users, doctors, appointments and every payment.

---

## Demo accounts

The three main demo accounts (Patient, Doctor, Admin) are one click away on the **Sign in** page ("Explore with a demo account"). The other demo accounts can be typed manually:

| Role | Email | Password | What you see |
|---|---|---|---|
| **Admin** | `admin@docslot.com` | `Admin@12345` | Platform dashboard, users, doctors, appointments, payments |
| **Patient** | `patient@docslot.com` | `Demo@12345` | Ayesha Siddiqua — upcoming visits, 10 payments, doctor's notes |
| **Doctor** | `doctor@docslot.com` | `Demo@12345` | Dr. Farhana Rahman — Cardiologist, appointments to approve/complete |
| Doctor (quick demo) | `arif.mahmud@docslot.com` | `Demo@12345` | Dr. Arif Mahmud — General Physician, $25 |
| Patient 2 | `rakib.hasan@docslot.com` | `Demo@12345` | Rakib Hasan — has a **PAID** visit waiting for the doctor to approve |

**Stripe test card:** `4242 4242 4242 4242` · any future expiry (e.g. `12/34`) · any CVC (`123`) · any name. No real money is charged.

---

## Roles, routes and features

| Route | Access | What it does |
|---|---|---|
| `/` | public | Landing page: live platform stats, specialty search, how it works, featured doctors, testimonials |
| `/doctors` | public | Doctor directory — **server-side** search, specialty filter, sort and pagination |
| `/doctors/[id]` | public | Doctor profile, 7-day date picker, live free slots, reason field, "Book & pay" (redirects to Stripe Checkout) |
| `/login`, `/register` | public | Email/password, **Continue with Google**, demo quick-login buttons; redirects back to the intended page |
| `/dashboard` | patient | Overview: next appointment banner, stat cards, recent appointments and payments |
| `/dashboard/appointments` | patient | Own appointments — search, status filter, sort, pagination |
| `/dashboard/appointments/[id]` | patient | Timeline, payment verification banner, **Pay now**, reschedule, cancel, delete (cancelled unpaid only), doctor's notes |
| `/dashboard/payments` | patient | Payment history with lifetime totals |
| `/dashboard/profile` | patient | Edit name/phone, change password |
| `/doctor/dashboard` | doctor | Stats, monthly earnings bar chart, status donut, latest bookings |
| `/doctor/appointments` | doctor | Own schedule — search, status filter, sort, pagination |
| `/doctor/appointments/[id]` | doctor | Approve / decline a PAID visit, mark CONFIRMED as completed with a note, save patient-facing notes, reschedule |
| `/doctor/profile` | doctor | Edit specialization, clinic, fee, experience, bio |
| `/admin/dashboard` | admin | Platform totals, revenue bar chart, booking volume area chart, status donut, specialization bars, recent activity |
| `/admin/users` | admin | Search, role/status filter, sort, paginate; change role; block / unblock |
| `/admin/doctors` | admin | Search, filter, sort, paginate; add / edit / delete doctors |
| `/admin/appointments` | admin | Search, filter, sort, paginate; detail modal with history and payments; delete cancelled unpaid appointments |
| `/admin/payments` | admin | Search, filter, sort, paginate + revenue summary |
| `/admin/profile` | admin | Edit name/phone, change password |

Every private route is wrapped in a `RoleGuard`:

- not signed in → `/login?next=<the page you wanted>` and after signing in you land back on that page;
- signed in with the wrong role → redirected to your own dashboard (e.g. a patient opening `/admin/dashboard` goes to `/dashboard`);
- token present but the API is unreachable → a retry screen instead of a broken page;
- reloading a private page keeps you signed in (the token is restored before the guard decides).

Other shared behaviour: loading skeletons, empty states and error states with a **Try again** button on every data page, toast feedback (sonner), accessible dialogs with Escape/backdrop close, and a responsive layout for mobile (390 px), tablet and desktop.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16.5.3** (App Router, Turbopack) |
| UI | **React 19.3.1**, TypeScript 5 |
| Styling | **Tailwind CSS v4** (`@tailwindcss/postcss`), custom theme tokens in `src/app/globals.css` |
| Fonts | **Fraunces** (display) + **DM Sans** (body) via Google Fonts `<link>` in `src/app/layout.tsx` |
| Icons | `lucide-react` |
| Charts | `recharts` (bar, area, donut) |
| Toasts | `sonner` |
| Auth | JWT from the Express API, Google Identity Services button |
| Payments | Stripe-hosted Checkout (redirect) + server-side verification |

---

## Design language

DocSlot is meant to feel like a calm, trustworthy clinic rather than a generic dashboard template:

- **Palette:** deep teal (`brand-950` `#062e2a` → `brand-500` `#0B5D54`), warm cream (`#FBF8F2`) and a single coral accent (`#EE6A45`) used only for emphasis and calls to action.
- **Type:** `Fraunces` serif for headings (with italic accent words), `DM Sans` for interface text.
- **Dashboard shell:** a deep-teal sidebar with a cream active pill, dotted texture, role label and a quick-exit card; the page area stays warm cream with white cards.
- **Components:** pill buttons, soft rounded cards, status pills with dots, a status timeline, skeleton loaders and empty states — defined once in `src/components/ui.tsx` and reused across all three roles.
- **Landing page:** editorial hero with a hand-built "upcoming appointment" card, real stats from the API, specialty grid, how-it-works, featured doctors and a trust section.

---

## Authentication and token storage (a deliberate decision)

**Where the token is stored:** in `localStorage` under the key **`docslot_token`** (`src/lib/api.ts`). The JWT is attached to every private API call as `Authorization: Bearer <token>`. `src/components/auth.tsx` restores the user on first load by calling `GET /api/auth/me`; while that request is in flight the private pages show a loader instead of redirecting, so reloading a private page never kicks the user out.

**Why `localStorage` instead of an httpOnly cookie?**

- The API lives on a **different origin** (`docslot-server.vercel.app`) from the web app (`docslot-client.vercel.app`). Cross-site cookies require `SameSite=None; Secure` plus exact CORS credentials and a CSRF strategy, and they are increasingly blocked by browser third-party-cookie restrictions. A bearer token in an `Authorization` header works reliably across two separate Vercel deployments (and on localhost ports 3000/5000).
- The server stays stateless and simple to explain: every private route runs `authMiddleware`, which verifies the signature and reloads the user from MongoDB — so blocking a user or changing their role takes effect on the very next request even if the browser still holds an old token.
- The trade-off: `localStorage` is readable by JavaScript, so it is more exposed to XSS than an httpOnly cookie. DocSlot mitigates this by never rendering untrusted HTML (React escapes everything by default), validating every input on the server, using a strict Content-Security-minded component style (no `dangerouslySetInnerHTML`), keeping the token out of URLs and logs, and expiring it after 7 days. If the project moved to a single domain, moving the token to an httpOnly cookie would be the next hardening step.

**Google sign-in:** the page renders Google's official button (`src/components/GoogleButton.tsx`). Google returns an ID token (credential) to the browser, which sends it to `POST /api/auth/google`. The **server** verifies it with Google, checks the audience and issues DocSlot's own JWT — the browser never decides who the user is. New Google users always become patients.

---

## One design decision: hold the slot on the server, verify the payment on the server

**Decision:** booking is a two-step state machine owned by the API. `POST /api/appointments` creates a **PENDING** appointment that holds the doctor's slot for 30 minutes and returns a Stripe Checkout URL. When Stripe redirects back (`/dashboard/appointments/[id]?session_id=...`), the page calls `GET /api/payments/verify`, and the **server** asks Stripe whether the session is really paid before the appointment becomes **PAID**. MongoDB enforces "one active appointment per doctor, date and slot" with a partial unique index.

**Why?**

- **No double booking, even in a race.** Two patients clicking "Book & pay" at the same moment both pass any client-side check, so the guarantee has to live in the database. The losing request receives `409` and the page shows a clear message.
- **The slot is held while the patient pays.** Without a hold, two people could pay for the same time. A 30-minute hold reserves the slot during checkout; if the patient walks away, the hold expires and the slot is released automatically.
- **The browser is never trusted with money.** A success URL with `?session_id=...` proves nothing by itself — anyone can type it. The page only shows "Payment verified by our server" after the API has confirmed the payment with Stripe, and the appointment page reflects whatever the server says (including "Payment not completed yet" with a **Pay now** button).
- **The same idea drives the UI:** statuses are shown as a timeline (`PENDING → PAID → CONFIRMED → COMPLETED`) with the allowed next action for the current role, so a patient never sees a button they cannot use and a doctor only sees Approve/Decline on PAID visits and Complete on CONFIRMED visits.

The full backend version of this decision (partial unique indexes, idempotent payment confirmation, lazy expiry) is documented in the [server README](https://github.com/Nazu3872/docslot-server#one-design-decision-lock-the-slot-in-the-database-not-in-the-browser).

---

## Project structure

```
client/
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Fonts, metadata, <Toaster />
│   │   ├── globals.css           # Tailwind v4 theme tokens + component classes
│   │   ├── icon.svg              # Favicon (DocSlot mark)
│   │   ├── (site)/               # Public site group (navbar + footer layout)
│   │   │   ├── page.tsx          # Landing page
│   │   │   ├── doctors/page.tsx  # Doctor directory
│   │   │   ├── doctors/[id]/page.tsx  # Doctor profile + booking panel
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── dashboard/            # Patient workspace (RoleGuard role="patient")
│   │   │   ├── page.tsx
│   │   │   ├── appointments/page.tsx
│   │   │   ├── appointments/[id]/page.tsx
│   │   │   ├── payments/page.tsx
│   │   │   └── profile/page.tsx
│   │   ├── doctor/               # Doctor workspace (RoleGuard role="doctor")
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── appointments/page.tsx
│   │   │   ├── appointments/[id]/page.tsx
│   │   │   └── profile/page.tsx
│   │   └── admin/                # Admin workspace (RoleGuard role="admin")
│   │       ├── dashboard/page.tsx
│   │       ├── users/page.tsx
│   │       ├── doctors/page.tsx
│   │       ├── appointments/page.tsx
│   │       ├── payments/page.tsx
│   │       └── profile/page.tsx
│   ├── components/
│   │   ├── auth.tsx              # AuthProvider: token in localStorage, /me restore, login/logout
│   │   ├── RoleGuard.tsx         # Private-route guard with redirect-back and retry screen
│   │   ├── DashboardShell.tsx    # Teal sidebar + topbar shell for all workspaces
│   │   ├── ui.tsx                # StatusPill, Modal, ConfirmDialog, Pagination, StatusTimeline, EmptyState, ErrorState, skeletons…
│   │   ├── charts.tsx            # Recharts: RevenueBars, AppointmentsArea, StatusDonut, SpecializationBars
│   │   ├── GoogleButton.tsx      # Google Identity Services button
│   │   ├── Navbar.tsx, Footer.tsx, Logo.tsx, DoctorCard.tsx, SpecialtyIcon.tsx, ProfileForms.tsx
│   └── lib/
│       ├── api.ts                # fetch wrapper: base URL, bearer token, timeout, error normalising
│       ├── types.ts              # Shared TypeScript types
│       ├── format.ts             # Money, dates (Asia/Dhaka), status labels, safeNextForRole, roleHome
│       └── cn.ts                 # clsx + tailwind-merge
├── .env.example
├── next.config.ts
├── postcss.config.mjs
└── package.json
```

---

## Run locally

Requirements: Node.js 20+ (tested on Node 24) and the DocSlot API running (locally on `http://localhost:5000` or the live URL).

```bash
npm install

# create the env file
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local

npm run dev                    # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the Next.js dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |

### Environment variables

| Variable | Local | Production |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000` | `https://docslot-server.vercel.app` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `https://docslot-client.vercel.app` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth Web client id (same value as the server's `GOOGLE_CLIENT_ID`) | same |

`NEXT_PUBLIC_*` values are inlined at build time, so they must be set in Vercel **before** deploying.

---

## Deployment (Vercel)

1. Import the repository into Vercel as a Next.js project (or run `vercel --prod`).
2. Add the three `NEXT_PUBLIC_*` environment variables for Production and Preview.
3. Deploy. The client talks to `NEXT_PUBLIC_API_URL`; the API allows `*.vercel.app` origins via CORS.
4. **Google sign-in on the live domain:** in Google Cloud Console → *APIs & Services → Credentials → OAuth 2.0 Client ID (Web)* add `https://docslot-client.vercel.app` to **Authorized JavaScript origins** (keep `http://localhost:3000`). Without this, Google blocks the button on the live domain.

---

## Notes

- All dates and "today" calculations use **Asia/Dhaka** so patients and doctors in Bangladesh see the same day as the server.
- Prices are shown in USD (`$`) to match the Stripe test payments.
- The client never contains secret keys — only the public API URL, app URL and Google client id.
- If a deployed page looks outdated, do a hard refresh (**Ctrl + F5**).
