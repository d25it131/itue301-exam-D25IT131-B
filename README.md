# MediSlot — Clinic Appointment Booking System

**University:** CHARUSAT (CSPIT)  
**Subject:** Advanced Web Development Frameworks (ITUE301) — 5th Semester, B.Tech IT  
**Student:** Vishva Patel (`D25IT131`) | Batch: `C2` | Exam Set: `Set-B`  
**Repository:** https://github.com/d25it131/itue301-exam-D25IT131-B

---

## 1. Project Overview

MediSlot is a full-stack Clinic Appointment Booking System built according to the ITUE301 Set-B practical examination specification. Patients can register, sign in, browse doctors and fees, book in-person or video consultations (with automatic 20% video fee discount), filter appointments client-side, and cancel booked appointments. Authenticated doctors can manage clinic doctor availability and advance appointment consultation statuses in strict order through a lazy-loaded Doctor Panel.

---

## 2. Technology Stack

- **Frontend:** React 19, Vite 6, React Router DOM 7
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Community Server + Mongoose (`medislot`)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`, 1-hour expiry) + `bcrypt`
- **Caching:** `node-cache` (60s TTL, key `doctors:all`)
- **Asynchronous Events:** Node.js `EventEmitter` (`appointment-booked` listener)

---

## 3. Installation & Setup Instructions

### Prerequisites
- Node.js & npm
- Local MongoDB Community Server running on `127.0.0.1:27017` (or MongoDB Atlas URI)

### Backend Setup (`backend/`)
```cmd
cd backend
npm install
copy .env.example .env
```
Update `backend/.env` with your `MONGO_URI` and a strong `JWT_SECRET`, then seed initial doctors and the demo doctor account:
```cmd
npm run seed
```

### Frontend Setup (`frontend/`)
```cmd
cd frontend
npm install
copy .env.example .env
```

---

## 4. Environment Variables

### `backend/.env.example`
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_strong_random_secret
```

### `frontend/.env.example`
```env
VITE_API_URL=http://localhost:5000/api/v1
```

Actual `.env` files remain local only and are ignored by `.gitignore`.

---

## 5. Startup & Build Commands

- **Start Backend (Terminal 1 inside `backend/`):**
  ```cmd
  npm run dev
  ```
- **Start Frontend Dev Server (Terminal 2 inside `frontend/`):**
  ```cmd
  npm run dev
  ```
- **Production Build & Preview (inside `frontend/`):**
  ```cmd
  npm run build
  npm run preview
  ```

---

## 6. Project Folder Structure

```text
MediSlot/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   ├── SlotReservation.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── seed/seedDoctors.js
│   ├── utils/
│   │   ├── cache.js
│   │   └── dateHelpers.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   └── NavBar.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── routes/ProtectedRoute.jsx
│   │   ├── services/api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── screenshots/
│   ├── task1-react/
│   ├── task2-performance/
│   ├── task3-api/
│   ├── task4-mongodb/
│   ├── task5-cache-events/
│   └── final-application/
├── .env.example
├── .gitignore
└── README.md
```

---

## 7. API Endpoints & Richardson Maturity Model

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new patient (`role: "patient"` enforced) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1-hour JWT |
| `GET` | `/api/v1/doctors` | Public | Fetch all doctors (cached with `node-cache`, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Update doctor availability/details and invalidate cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment with atomic slot locking and async reminder |
| `GET` | `/api/v1/appointments/my` | Patient | Fetch logged-in patient's appointments (newest first) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel `booked` appointment and release reserved slot |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status (`booked` → `checked-in` → `in-consultation` → `completed`) |

### Richardson Maturity Model
This API satisfies **Richardson Maturity Model Level 2** because it exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) along with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include hypermedia links (HATEOAS), which would be required for Level 3.

---

## 8. Database Models, Indexes & Concurrency (`medislot`)

- **`User` (`timestamps: true`):** `name`, `email` (unique, lowercase), `password` (`select: false`, bcrypt hashed), `phone` (10-digit regex), `role` (`patient`, `doctor`, `admin`; default `patient`).
- **`Doctor` (`timestamps: true`):** `name`, `specialization`, `consultationFee` (`100`–`5000`), `isAvailable` (default `true`). Seeded with 4 doctors (including `Dr. Rohan Kulkarni` with `isAvailable: false`).
- **`Appointment` (`timestamps: true`):** `appointmentNo` (unique, `MS...`), `patientId` (ref `User`), `doctorId` (ref `Doctor`), `date` (normalized to midnight UTC), `timeSlot` (8 slots `09:00`–`12:30`), `visitType` (`in-person` / `video`), `fee` (server-calculated, min `0`), `status` (`booked`, `checked-in`, `in-consultation`, `completed`, `cancelled`).
  - **Indexes:** `{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }`.
- **`SlotReservation` (`timestamps: true`):** Separate lock collection with a **unique** index on `{ doctorId: 1, date: 1, timeSlot: 1 }`. Simultaneous booking requests race on inserting into `SlotReservation`, and MongoDB rejects the second insert with duplicate key error `11000` (mapped to HTTP `409`). Cancelling an appointment removes its `SlotReservation` so the slot becomes available again, and failed appointment saves clean up any created lock.
- **Database Error Mapping (`errorHandler.js`):** Mongoose `ValidationError` → `400`, Duplicate Key `11000` → `409`, `CastError` → `400`.

---

## 9. React Component Architecture

- **`AuthContext`:** Stores `{ user, token, role, login, logout }` using `useState` and `localStorage` persistence.
- **`ProtectedRoute`:** Redirects unauthenticated visitors to `/` and redirects non-doctor users on `/doctor` to `/my-appointments`.
- **`NavBar`:** Uses React Router `Link`; displays role-appropriate links (`Book Appointment`, `My Appointments`, and `Doctor Panel` for doctors only).
- **`LoginPage` & `RegisterPage`:** Controlled authentication forms integrated with `/auth/login` and `/auth/register`.
- **`BookAppointmentPage`:** Fetches doctors (`GET /api/v1/doctors`), computes payable fee at render time (`100%` in-person, `80%` rounded for video), and submits to `POST /api/v1/appointments`.
- **`MyAppointmentsPage` & `AppointmentCard`:** Fetches `GET /api/v1/appointments/my`, handles loading/empty/error states (`"Unable to load your appointments. Please try again."`), filters client-side by status + visit type, cancels `booked` appointments in place, and auto-logs out on `401`. `AppointmentCard` formats dates as `DD/MM/YYYY`, shows `VIDEO` only for video visits, and shows Cancel only for `booked`.
- **`DoctorPanel`:** Adapted strictly to the existing 8-endpoint backend API—displays clinic doctors with availability toggles (`PATCH /api/v1/doctors/:id`) and updates/tracks appointment status progression (`PATCH /api/v1/appointments/:id/status`) by Appointment Number (`MS...`) or MongoDB ID.

---

## 10. Authentication & Authorization

- Registration always enforces `role: "patient"` regardless of client input and hashes passwords with `bcrypt`.
- Login verifies password hash via `bcrypt.compare()` and signs a 1-hour JWT (`{ id, role }`).
- `authGuard` validates the `Authorization: Bearer <token>` header (`401` on missing/invalid/expired).
- `authorize(...roles)` restricts doctor routes (`PATCH /api/v1/doctors/:id`, `PATCH /api/v1/appointments/:id/status`) and patient booking/listing routes (`403` on unauthorized roles).

---

## 11. Lazy Loading Architecture (`DoctorPanel`)

`DoctorPanel` is loaded via `React.lazy(() => import('./pages/DoctorPanel'))` and wrapped in `<React.Suspense fallback={<div className="card loading-box">Loading doctor tools...</div>}>` inside `<ProtectedRoute allowedRoles={['doctor']}>`. Because `ProtectedRoute` redirects patients and unauthenticated visitors before `<Suspense>` renders `<DoctorPanel />`, patient pages never download the separate `DoctorPanel` JavaScript chunk.

---

## 12. Before-and-After Bundle Size Comparison (`npm run build`)

Measured directly from Vite production builds (`frontend/`) before and after wrapping `DoctorPanel` with `React.lazy()` and `React.Suspense`:

| Build Metric | Before Lazy Loading (Static Import) | After Lazy Loading (`React.lazy`) | Difference |
|---|---|---|---|
| Main JS Bundle | `286.09 kB` (gzip `89.00 kB`) | `280.82 kB` (gzip `88.24 kB`) | **`-5.27 kB` (`-1.84%`)** initial JS |
| Separate `DoctorPanel` Chunk | `0.00 kB` (bundled in main) | `6.66 kB` (gzip `2.31 kB`) | Split into `DoctorPanel-Bb9yhz41.js` |
| Total JS Size (All Chunks) | `286.09 kB` (gzip `89.00 kB`) | `287.48 kB` (gzip `90.55 kB`) | `+1.39 kB` (async chunk loader overhead) |
| CSS Bundle | `5.41 kB` (gzip `1.54 kB`) | `5.41 kB` (gzip `1.54 kB`) | `0.00 kB` |
| `dist/index.html` | `0.42 kB` (gzip `0.28 kB`) | `0.42 kB` (gzip `0.28 kB`) | Only loads main JS; `DoctorPanel` loads on `/doctor` |

*(Note: Prior commit `98ad701` before `DoctorPanel` existed built `279.56 kB` for the main bundle with a placeholder component.)*

---

## 13. Cache Performance Measurement (`GET /api/v1/doctors`)

Measured against local MongoDB (`medislot`) with `node-cache` TTL = `60` seconds and key `doctors:all` (cache invalidated via `PATCH /api/v1/doctors/:id` before MISS 2 and MISS 3):

| Request | `X-Cache` Header | Client Round-Trip Time (ms) | Server Processing Time (ms) |
|---|---|---|---|
| Request 1 (Initial cold cache) | `MISS` | `9.56` | `5.71` |
| Request 2 (After doctor update invalidation) | `MISS` | `6.95` | `4.84` |
| Request 3 (After doctor restore invalidation) | `MISS` | `6.66` | `4.56` |
| **Average MISS** | — | **`7.72 ms`** | **`5.04 ms`** |
| Request 1 (Cached) | `HIT` | `4.78` | `1.92` |
| Request 2 (Cached) | `HIT` | `3.03` | `1.06` |
| Request 3 (Cached) | `HIT` | `3.43` | `1.16` |
| **Average HIT** | — | **`3.75 ms`** | **`1.38 ms`** |

---

## 14. Asynchronous Reminder (`EventEmitter`) Evidence

Observed server console log order during `POST /api/v1/appointments`:

```text
[REMINDER] start | appointmentNo=MS1796722023528975 | doctor=Dr. Aarav Mehta | date=2026-12-09 | slot=11:00
[POST] /api/v1/appointments 201 24.79 ms
[REMINDER] done | SMS reminder sent for MS1796722023528975 (Dr. Aarav Mehta, 2026-12-09 11:00)
```

The HTTP `201` response completed in `24.79 ms` (`26.71 ms` client round-trip) before the 2-second simulated SMS reminder finished.

---

## 15. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running three Node.js backend instances behind a load balancer breaks in-memory state: `node-cache` becomes inconsistent because updating a doctor on Instance A only invalidates Instance A's local cache while Instances B and C serve stale data until TTL expires, and an in-process `EventEmitter` only triggers listeners inside the instance that created the appointment. Similarly, a naive find-before-create slot check fails under concurrent requests across instances due to read-before-write race conditions. In production, this is solved by sharing cache state in **Redis** (with centralized invalidation), dispatching reminders through a durable shared queue (**RabbitMQ**, **Apache Kafka**, or **BullMQ/SQS**), and enforcing atomic slot uniqueness at the database layer (via a unique `SlotReservation` collection key or unique partial index).

---

## 16. Testing Results Summary

- **Backend Integration Audit (verified via live Express + MongoDB `medislot`):**
  - Registration forces `patient` role (`201`), rejects duplicate email (`409`), validates phone (`400`).
  - Login returns 1-hour JWT (`exp - iat = 3600`), omits password hash, rejects invalid credentials (`401`).
  - Missing/invalid JWT returns `401`; unauthorized roles return `403`.
  - Simultaneous `Promise.all` booking on the same slot returns one `201` and one `409` via `SlotReservation`.
  - Failed `Appointment.create` cleans up its `SlotReservation` (`0` orphaned locks).
  - Non-owner cancel returns `403`; owner cancel returns `200`, releases slot, and allows rebooking (`201`).
  - Doctor status progression enforces `booked → checked-in → in-consultation → completed` (`400` on skipped/backward transitions).
  - Cache `MISS`/`HIT` headers, invalidation on `PATCH /api/v1/doctors/:id`, one-time `reminderListener` registration (`listenerCount = 1`), and non-blocking `201` before `[REMINDER] done` all verified.
- **Frontend Production Build (`npm run build`):**
  - Succeeded in `1.85s` (`52 modules transformed`), producing `dist/assets/index-BKLVEz4t.js` (`280.82 kB`) and separate lazy chunk `dist/assets/DoctorPanel-Bb9yhz41.js` (`6.66 kB`).
  - `dist/index.html` references only the main bundle (`index-BKLVEz4t.js`), confirming `DoctorPanel` is only requested when `/doctor` is accessed by a doctor.
- **Note on Browser Network / Slow 3G Testing:** Automated Chrome DevTools connection was unavailable (`DevToolsActivePort` not enabled on host Chrome), so live browser Network tab verification and screenshots must be captured manually in Chrome DevTools using the steps below.

---

## 17. Screenshots & Evidence Checklist

Capture genuine screenshots into the corresponding folders:

- `screenshots/task1-react/`: Doctor list + booking form, In-Person vs Video fee calculation, booking confirmation with `MS...`, My Appointments, combined filters, cancelled card.
- `screenshots/task2-performance/`:
  - `01-doctor-dashboard.png` (Doctor Dashboard + availability toggles)
  - `02-doctor-appointment-status.png` (Appointment status updated via `DoctorPanel`)
  - `03-lazy-loading-fallback.png` (`Loading doctor tools...` visible under Slow 3G throttling)
  - `04-production-build-chunks.png` (Terminal showing `npm run build` output with `DoctorPanel-*.js`)
  - `05-patient-no-doctor-chunk.png` (Chrome Network tab on `/my-appointments` showing no `DoctorPanel` JS request)
  - `06-doctor-chunk-loaded.png` (Chrome Network tab on `/doctor` showing `DoctorPanel-*.js` downloaded)
  - `07-performance-comparison.png` (Before/after bundle size comparison table)
- `screenshots/task3-api/`: Postman/Thunder Client requests (`201`, `401`, `403`, `409`), Express `requestLogger` console logs.
- `screenshots/task4-mongodb/`: MongoDB Compass showing `medislot` (`users`, `doctors`, `appointments`, `slotreservations`) and a validation/duplicate error response.
- `screenshots/task5-cache-events/`: `X-Cache: MISS`, `X-Cache: HIT`, cache invalidation after `PATCH /api/v1/doctors/:id`, timing measurements, and terminal `[REMINDER] start` → `POST 201` → `[REMINDER] done`.
- `screenshots/final-application/`: End-to-end logged-in views and final clean state.
