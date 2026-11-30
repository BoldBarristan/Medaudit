# MedAudit

MedAudit is a web application for checking and auditing medical bills. You can upload a bill (PDF/JPG/PNG) or enter the charges manually, run configurable audit rules on the line items, review any flagged charges with notes, and print an audit report.

**Note:** Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Axios, Chart.js (`react-chartjs-2`)
- **Backend:** Node.js, Express.js (JavaScript)
- **Database:** MongoDB with Mongoose (falls back to `mongodb-memory-server` automatically if MongoDB is not running locally)
- **Auth & Uploads:** JWT, `bcryptjs`, `multer` (PDF/JPG/PNG up to 5 MB), `express-validator`, `helmet`

All money values are stored and calculated in integer **paise** (`1 INR = 100 paise`) to avoid JavaScript floating-point rounding issues, and formatted in `₹` on the frontend.

---

## Project Layout

```text
medaudit/
  server/
    src/
      config/         db.js, env.js
      models/         User, Bill, BillLineItem, AuditRule, AuditRun, AuditResult, ReviewNote, ReferenceCategory
      routes/         auth, bills, audits, rules, notes, reports, dashboard, categories
      controllers/    route handlers
      middleware/     auth, role, upload, validate, rateLimit, errorHandler
      services/
        auditEngine/  engine.js, money.js, rules/ (AR-001.js to AR-006.js)
        reportService.js
        extractionService.js  (stub returning null; ready for OCR later)
      seed/           seedAdmin, seedCategories, seedRules, seedDemoBills
    tests/            auth.test.js, bills.test.js, auditEngine.test.js, workflow.test.js
    uploads/          uploaded bill files (ignored by git, served only via authenticated route)
  client/
    src/
      pages/          Login, Register, Dashboard, UploadBill, BillForm, MyBills, BillDetail, AuditReport, Rules, Profile
      components/     Navbar, Sidebar, StatCard, StatusBadge, BillTable, LineItemEditor, FlagList, ProtectedRoute
      context/        AuthContext.jsx
      api/            axios.js
  docs/               project report and presentation
  .env.example
  DECISIONS.md
```

---

## Running Locally

### Prerequisites
- Node.js (v18 or newer) and npm
- MongoDB is optional. If a local MongoDB server is running on port `27017`, the app will use it. If not, the backend starts an in-memory MongoDB instance and seeds the demo data automatically on startup.

### Environment Variables
Copy `.env.example` to `server/.env` if you want to customize settings:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/medaudit
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=24h
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=uploads
MAX_FILE_SIZE_BYTES=5242880
```

### Start the App

```bash
cd medaudit
npm install
npm run seed
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`
- Health check: `http://localhost:5000/api/health`

### Run Tests

```bash
npm test
```

This runs 4 Jest + Supertest suites (31 tests total) covering authentication, file upload validation, bills CRUD & ownership checks, all 6 audit rules, reviewer notes, admin rule versioning, and report generation.

---

## Demo Accounts (Synthetic Data Only)

| Role | Email | Password | What they can do |
|---|---|---|---|
| User | `user@medaudit.local` | `User@123` | Upload/edit/delete own bills, run audits, view own history and reports |
| Reviewer | `reviewer@medaudit.local` | `Reviewer@123` | View all bills, inspect flags, add `COMMENT` / `RESOLVE` / `ESCALATE` notes |
| Admin | `admin@medaudit.local` | `Admin@123` | Everything above + create new versions of audit rules and edit reference categories |

### Seeded Reference Categories (INR)
- `CONS` (Consultation): ₹300 – ₹1,500
- `DIAG` (Diagnostics): ₹200 – ₹5,000
- `MED` (Medication): ₹50 – ₹3,000
- `ROOM` (Room Charges): ₹1,000 – ₹15,000
- `PROC` (Procedure): ₹1,500 – ₹50,000

### Seeded Demo Bills
1. `AP-2026-1001` — Clean bill (`AUDITED`)
2. `FT-2026-2002` — Total mismatch (`AR-001` -> `FLAGGED`)
3. `MX-2026-3003` — Zero quantity line item (`AR-002` -> `FLAGGED`)
4. `AP-2026-1001` (2nd entry) — Duplicate bill (`AR-003` -> `REVIEW`)
5. `MN-2026-5005` — Duplicate line item (`AR-006` -> `REVIEW`)
6. `CA-2026-6006` — Consultation billed at ₹12,000 (`AR-004` -> `FLAGGED`)
7. `MISSING-REF-007` — Missing/unverified provider (`AR-005` -> `REVIEW`)
8. `CC-2026-8008` — Multiple issues (`AR-001`, `AR-002`, `AR-004` -> `FLAGGED`)

---

## Demo Walkthrough (SRS Appendix A Checklist)

- **FR1 (Auth & Roles):** Try logging in with a wrong password (blocked with 401), then log in with `user@medaudit.local` / `User@123`.
- **FR2 (File Upload):** On `/upload`, try uploading a `.txt` file (rejected), then upload a `.pdf`, `.jpg`, or `.png` under 5 MB.
- **FR3 & FR4 (Manual Entry & Schema):** On `/bills/new`, submit empty/invalid values to see validation errors, then save a valid bill and check the normalized line items.
- **FR5 (Clean Audit):** Open `AP-2026-1001` and click **Re-run Audit** to see all 6 rules pass and a new audit run saved in history.
- **FR6 (Total Mismatch):** Open `FT-2026-2002` to see `AR-001` flag the ₹1,500 mismatch between declared and calculated totals.
- **FR7 (Out-of-Range Charge):** Open `CA-2026-6006` to see `AR-004` highlight the ₹12,000 consultation row.
- **FR8 (Duplicates):** Open the duplicate `AP-2026-1001` (`AR-003`) and `MN-2026-5005` (`AR-006`).
- **FR9 (Results & Notes):** Log in as `reviewer@medaudit.local`, open `FT-2026-2002`, and post a `RESOLVE` or `ESCALATE` note.
- **FR10 (Search & Filter):** Use the filters on `/bills` by status, provider, date range, or amount.
- **FR11 (Printable Report):** Click **Download Report** on any bill to view/print the HTML report with summary, rule outcomes, notes, and disclaimer.
- **FR12 (Admin Rule Versioning):** Log in as `admin@medaudit.local`, go to `/rules`, click **New Version** on `AR-001`, and update `tolerance_paise`. Version 1 stays saved as inactive while Version 2 becomes active.
