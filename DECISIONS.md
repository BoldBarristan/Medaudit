# MedAudit Architecture & Implementation Decisions (DECISIONS.md)

As per project guidelines and SRS v1.0 specifications, when requirements permit multiple implementation options, the simplest, most robust, and demo-ready options are selected and documented here.

---

### Decision 1: Monetary Arithmetic & Storage (Paise Representation)
- **Problem**: IEEE 754 floating-point numbers lead to rounding errors (e.g., `0.1 + 0.2 !== 0.3`) in financial and medical billing systems.
- **Decision**: All financial amounts in the database and API payloads are stored and calculated as integers representing **paise** (1 INR = 100 paise).
  - Example: ₹1,250.50 is stored and calculated as `125050`.
  - Frontend display helper converts paise to formatted INR strings using `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
  - Form inputs accept decimal rupees from users and convert to integer paise before dispatching to the API.

---

### Decision 2: MongoDB Zero-Config Fallback with `mongodb-memory-server`
- **Problem**: Evaluators and academic examiners may not have a MongoDB daemon running on `localhost:27017` on their host machines.
- **Decision**: The backend database connection module (`src/config/db.js`) checks for `MONGODB_URI`. If a running MongoDB server is detected at the configured URI, it connects directly. If connection fails or no URI is provided, it automatically boots an in-memory MongoDB instance (`mongodb-memory-server`) with zero manual setup. This guarantees that `npm run seed`, `npm test`, and `npm run dev` succeed on any clean machine.

---

### Decision 3: Replaceable Extraction Service (SRS Assumption A3)
- **Problem**: Heavy OCR dependencies can be brittle and require binary dependencies (such as Tesseract OCR or native libraries).
- **Decision**: `src/services/extractionService.js` defines an asynchronous interface `extractBillData(file)`. Initially it returns `null`, gracefully triggering the manual review/correction step in the UI as specified in SRS Part 2 & Part 3. The interface is clean and ready for drop-in Tesseract.js integration once core MVP phases are verified.

---

### Decision 4: Immutable Audit Runs & Versioned Rules
- **Problem**: Historical audit results must remain reproducible and tamper-evident even if audit rules or category reference ranges are modified later (SRS Section 2.4 A5, NFR8).
- **Decision**:
  - `AuditRun` and `AuditResult` collections are write-once (immutable).
  - Rules in `AuditRules` are keyed by compound index `{ rule_id, version }`.
  - When an administrator modifies a rule via `POST /api/rules/:rule_id/version`, the previous version remains untouched with `active: false` (or archived), and a new version increment (`version: N + 1`) is created with `active: true`.
  - Each `AuditResult` records both `rule_id` and the exact `rule_version` evaluated.

---

### Decision 5: Disclaimer Visibility
- **SRS Requirement**: The system must never make clinical, legal, or fraud determinations.
- **Decision**: The disclaimer `"Flagged means an exception under configured rules, not a legal, clinical, or fraud determination."` is permanently anchored in the main application footer and rendered prominently at the top and bottom of all generated audit reports.

---

### Decision 6: Multer File Upload Security & Storage
- **Decision**: Uploaded files (PDF, PNG, JPG) are limited to 5 MB. Validation inspects both file extension and MIME type. Files are saved with randomized unique filenames (`crypto.randomUUID()`) in `server/uploads/` (git-ignored). Uploaded files are served ONLY through the authenticated route `GET /api/bills/:id/file` with strict ownership checks (no public direct static folder).

---

### Decision 7: Automatic Demo Seeding When Running In-Memory MongoDB
- **Problem**: If no local MongoDB daemon is running, `npm run seed` seeds an ephemeral in-memory database that shuts down when the seed process exits, leaving `npm run dev` with an empty database.
- **Decision**: On server startup (`src/server.js`), after connecting to MongoDB, the server checks `User.countDocuments()`. If zero users exist (as on a fresh in-memory instance), it automatically invokes the seed scripts (`seedAdmin`, `seedCategories`, `seedRules`, `seedDemoBills`). When connected to a persistent MongoDB already seeded via `npm run seed`, `User.countDocuments() > 0` and auto-seeding is skipped.

