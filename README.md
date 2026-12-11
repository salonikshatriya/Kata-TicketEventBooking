# EventHub — Event Ticket Booking System (TDD Kata)

EventHub is a full-stack **Event Ticket Booking System** built using **Test-Driven Development (TDD)** with a clean Red-Green-Refactor commit history, SOLID service/controller architecture, real **MongoDB** persistence, **Node.js + Express + TypeScript** REST API, and a responsive **React + Tailwind CSS** Single-Page Application.

---

## Table of Contents

- [Features & Business Rules](#features--business-rules)
- [Tech Stack & Architecture](#tech-stack--architecture)
- [Screenshots](#screenshots)
- [API Endpoints](#api-endpoints)
- [Local Setup & Running](#local-setup--running)
- [Test Report](#test-report)
- [My AI Usage](#my-ai-usage)

---

## Features & Business Rules

### Authentication & Authorization
- **User Registration & Login**: Passwords hashed with `bcryptjs`; stateless JWT authentication (`Bearer <token>`) protecting all Event and Booking endpoints.
- **Role-Based Access Control (RBAC)**: Public registration always assigns the `user` role; `admin`-only routes (`POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats`) reject standard users with `403 Forbidden`.

### Events & Search
- Each event stores: unique ID, unique `eventCode` (normalized uppercase), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), `dateTime`, `ticketPrice`, `seatsAvailable`, and optional `description`.
- **Unique Event Code**: Creating or updating an event with an existing `eventCode` (case-insensitive) is rejected with `409 Conflict`.
- **Upcoming Events & Search**: `GET /api/events` lists upcoming events (`dateTime > now`) sorted chronologically; `GET /api/events/search` filters by keyword (`q`), `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).

### Bookings & Cancellations
- **Whole-Number Ticket Validation**: Ticket counts must be an integer `>= 1` and `<= seatsAvailable`; invalid requests return `400 Bad Request` without modifying `seatsAvailable`.
- **No Past-Event Bookings**: Events whose `dateTime` has already passed cannot be booked.
- **Atomic Seat Deduction & Price Locking**: Booking uses an atomic conditional MongoDB update (`$inc: { seatsAvailable: -tickets }` with `seatsAvailable >= tickets` and `dateTime > now`) and locks `totalPrice` at the event's `ticketPrice` at booking time.
- **Safe Cancellation**: Only the booking owner can cancel, and only before the event starts. Cancelling atomically transitions status from `confirmed` to `cancelled` (preventing double cancellation) and returns tickets to `seatsAvailable`.

---

## Tech Stack & Architecture

- **Backend**: Node.js, Express 4, TypeScript, Mongoose (MongoDB), `bcryptjs`, `jsonwebtoken`, Vitest, Supertest
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons, Vitest + React Testing Library
- **Database**: MongoDB (`mongodb://127.0.0.1:27017/event_booking`)

```text
├── backend/
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── controllers/    # Thin HTTP request/response handlers
│   │   ├── errors/         # Typed AppError hierarchy
│   │   ├── middleware/     # JWT auth, Admin guard, centralized error handler
│   │   ├── models/         # Mongoose schemas (User, Event, Booking)
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # Business logic & atomic DB operations
│   │   ├── utils/          # Shared validation & regex helpers
│   │   ├── app.ts          # Express app factory
│   │   ├── seed.ts         # Idempotent demo users & sample events seeder
│   │   └── server.ts       # Production server entrypoint
│   └── tests/              # Supertest + Vitest integration tests (Auth, Events, Bookings)
├── frontend/
│   └── src/
│       ├── api/            # Typed fetch wrapper with Bearer token injection
│       ├── components/     # AuthPage, Navbar, EventCard, BookTicketModal, SearchFilters, MyBookingsView, AdminConsoleView
│       ├── context/        # AuthContext session management
│       ├── test/           # Vitest + React Testing Library component tests
│       └── utils/          # Currency, date, and category badge formatters
├── docs/screenshots/       # Application UI screenshots
└── prompts/                # Raw AI session transcript (.jsonl)
```

---

## Screenshots

### 1. Sign In & Registration (with Demo Quick-Fill)
![Login and Registration Page](docs/screenshots/01-login-auth.png)

### 2. Discover Upcoming Events & Filters
![Discover Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. My Bookings & Cancellation
![My Bookings View](docs/screenshots/03-my-bookings.png)

### 4. Admin Event Management Console
![Admin Console View](docs/screenshots/04-admin-console.png)

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new attendee account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Protected | Fetch current authenticated user profile |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Filter events (`q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel own booking before event starts |

---

## Local Setup & Running

### Prerequisites
- **Node.js** v20+ (tested on v22.14.0) and **npm**
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or provide a custom `MONGODB_URI`)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` if needed (defaults to `PORT=4000`, `MONGODB_URI=mongodb://127.0.0.1:27017/event_booking`, `CORS_ORIGIN=http://localhost:5173`).

Seed demo accounts and sample upcoming events:
```bash
npm run seed
```
Demo credentials created by `seed`:
- **Attendee**: `user@eventhub.com` / `User@123`
- **Admin**: `admin@eventhub.com` / `Admin@123`

Build and start the backend API:
```bash
npm run build
npm start
# Or for hot-reload development:
npm run dev
```

### 2. Frontend Setup
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://127.0.0.1:4000`).

---

## Test Report

### Backend Integration Suite (`backend/`)
Command: `npm run test:coverage`

- **Test Files**: `3 passed (3)` (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`)
- **Total Tests**: `27 passed (27)` (9 Auth + 10 Events + 8 Bookings)

| Area | Stmts % | Branch % | Funcs % | Lines % |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **86.63%** | **69.23%** | **95.65%** | **86.63%** |
| `src/models/` (`User`, `Event`, `Booking`) | 100% | 100% | 100% | 100% |
| `src/routes/` (`auth`, `event`, `booking`) | 100% | 100% | 100% | 100% |
| `src/controllers/` | 92.00% | 80.85% | 100% | 92.00% |
| `src/services/` (`Auth`, `Event`, `Booking`) | 85.11% | 63.72% | 100% | 85.11% |
| `src/errors/AppError.ts` | 94.11% | 100% | 85.71% | 94.11% |

### Frontend Component Suite (`frontend/`)
Command: `npm test`

- **Test Files**: `1 passed (1)` (`src/test/components.test.tsx`)
- **Total Tests**: `5 passed (5)` — verifies `EventCard` Book button enabled/disabled states (sold-out & past events), `BookTicketModal` live total price calculation & submission, and `MyBookingsView` conditional Cancel button rendering.

---

## My AI Usage

### AI Tools Used
- **Antigravity AI Coding Assistant (powered by Gemini)**: Used throughout design, backend TDD implementation, frontend UI engineering, and browser-based end-to-end verification.

### How I Used AI
1. **Architecture & Schema Planning**: Used the assistant to structure a clean separation between Express routes, controllers, domain services, typed error classes (`AppError`), and Mongoose models so each module stayed focused on a single responsibility.
2. **TDD Red-Green-Refactor Workflow**: Collaborated with the assistant to write failing Supertest/Vitest integration tests first for Auth, Events, and Bookings (`test(...)` commits), then implement the minimal passing backend services (`feat(...)` commits), and finally extract shared validation/ObjectId helpers into `src/utils/validators.ts` (`refactor(...)` commit).
3. **Concurrency & Business Rule Edge Cases**: Used AI review to design atomic MongoDB `findOneAndUpdate` queries for ticket booking (guarding `seatsAvailable >= tickets` and `dateTime > now`) and cancellation (guarding `status === 'confirmed'`) to avoid race conditions without requiring a MongoDB replica set.
4. **Frontend UI & Component Testing**: Used AI to build the responsive React + Tailwind CSS interface (`AuthPage`, `EventCard`, `BookTicketModal`, `SearchFilters`, `MyBookingsView`, `AdminConsoleView`), write React Testing Library assertions, and perform automated browser verification against the live MongoDB-backed API.

### Reflection on Impact
AI significantly accelerated boilerplate creation (Express wiring, TypeScript DTOs, Tailwind layouts, and Supertest setup) while keeping focus on strict business rule verification. Writing tests before implementation caught Express v5 parameter typing nuances, duplicate-code edge cases, and seat-restoration behavior early, while running live browser verification ensured the end-to-end UX matched the API contract cleanly.
