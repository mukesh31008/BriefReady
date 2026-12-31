# BriefReady — AI-Powered Project Brief Reviewer

> **Turn Unclear Requests Into Clear Project Briefs.**

**Live Demo:** [https://brief-ready-pi-six.vercel.app/](https://brief-ready-pi-six.vercel.app/)  
**Repository:** [https://github.com/mukesh31008/BriefReady](https://github.com/mukesh31008/BriefReady)

BriefReady is a full-stack web application designed for freelancers, developers, designers, and small teams. It analyses raw client project requests (emails, chats, discovery notes) and converts them into **structured, evidence-verified, editable project briefs** — without making silent assumptions.

**Core principle:** *Never present assumptions as confirmed requirements. Clearly distinguish between **Confirmed** facts, **Unclear** statements, **Missing** decisions, **Scope Conflicts**, and unverified **Needs Review** items.*

---

## Three Major Technical Improvements (v2.0)

### 1. EvidenceGuard & Backend-Validated Brief Generation (`server/evidenceGuard.js`)
- Verifies **every** `confirmed`, `unclear`, `vague_phrases`, and `conflicts` quotation verbatim against the original client request (exact match or case-recovered verbatim span).
- **Never accepts unsupported or hallucinated quotations** — any item with a missing or fabricated quote is automatically moved to **`Needs Review`**.
- **Synthesizes the 11-section project brief on the backend exclusively from validated confirmed facts.** Raw LLM brief text is intentionally ignored so an AI model cannot sneak in unconfirmed deadlines, budgets, features, or responsibilities.

### 2. Deliverable Validation & Precision Scope Conflict Detection (`server/conflictDetector.js`)
- **Deliverable Validation:** The Deliverables Checklist is generated **exclusively** from validated `confirmed` requirements categorised as `Deliverable`. Features and unsupported AI-proposed checklist items are kept out of the checklist (unverified proposals move to `Needs Review`; pending decisions stay isolated in **Pending Confirmation**).
- **Scope Conflict Detection:** Detects contradictory requirements (e.g., *static/no-backend* vs. dynamic features, *no login* vs. user profiles, tight budget vs. complex scope, urgent turnaround vs. multi-feature build, overlapping content ownership, conflicting budget figures, competing deadlines, platform contradictions). Every conflict displays **both conflicting verbatim quotes**, explains *why* they conflict, and generates a **High-priority clarification question** — while avoiding false positives on ordinary compatible requests.

### 3. Transparent Brief Readiness Score (`shared/readiness.js`)
- A deterministic, explainable **0–100 documentation-completeness indicator** shared identically between backend and frontend:
  ```text
  Confirmed Scope Coverage (0–35)
  + Missing Decisions Resolved (0–35)
  + Open Clarification Questions Answered (0–30)
  − Conflict / Needs Review Penalties (capped at −15)
  ```
- Displays the full itemized breakdown in the UI and **updates live** as you mark clarification questions as answered.
- Clearly labeled as a **documentation-completeness indicator — NOT a prediction of project success**.

---

## Features & Functionalities

- **Landing Page:** Responsive SaaS homepage with illustrative preview, 3-step workflow, principles, highlights, and privacy modal.
- **Project Input Dashboard:** Request editor with live word/character counter, Clear button, strict validation (empty, short, oversized), and optional one-click test request chips.
- **Side-by-Side Analysis View:** Original request on the left with interactive highlighting; **Confirmed**, **Unclear**, **Missing**, **Ambiguity**, **Scope Conflicts**, and **Needs Review (EvidenceGuard)** cards on the right.
- **Editable 11-Section Project Brief:** Every unspecified section defaults to `"To be confirmed"`. Full-brief and per-section editing save automatically to browser `localStorage`.
- **Interactive Deliverables Checklist:** Check/uncheck, add, inline-edit, delete, and promote confirmed deliverables separately from **Pending Confirmation** items.
- **Prioritised Client Clarification Questions:** High / Medium / Low priority, live Readiness Score tracker, *Copy Individual*, *Copy All*, *Regenerate Questions*, and *Mark Answered*.
- **Copy & PDF Export:** Copy Original Request, Project Brief, Deliverables Checklist, Clarification Questions, Complete Analysis, or download a branded multi-page PDF (`jsPDF`) including Readiness Score, Conflicts, and Needs Review items.
- **Hardened API Security:** Strict CORS allowlist, sliding-window per-IP rate limiting (`429` + `Retry-After`), strict JSON & body validation, `AbortController` AI timeouts, security headers, secret redaction, consistent `{ ok, data/error, meta }` schema (`schema_version: "2.0"`), and automatic fallback to the transparent Rule-Based Analyser.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6 |
| Styling | Tailwind CSS 3, Plus Jakarta Sans, Inter, JetBrains Mono |
| Icons | Lucide React |
| Backend | Node.js, Express 4 (also exported as Vercel serverless function) |
| AI Integration (optional) | Google Gemini API (`gemini-2.5-flash`) or OpenAI API (`gpt-4o-mini`) — server-side only |
| Fallback Engine | Deterministic rule-based NLP analyser (`server/analyser.js`) |
| Shared Logic | Isomorphic Readiness Score calculator (`shared/readiness.js`) |
| Persistence (MVP) | Browser `localStorage` |
| PDF Generation | `jsPDF` |
| Testing | Node.js built-in test runner (`node --test`) |

---

## Project Architecture

```text
BriefReady/
├── api/
│   └── index.js                 # Vercel serverless entry wrapping createApp()
├── scripts/
│   └── dev.js                   # Starts Express backend + Vite dev server
├── shared/
│   └── readiness.js             # Isomorphic Brief Readiness Score (backend + UI)
├── server/
│   ├── app.js                   # Express app factory (CORS, rate limit, validation, schema)
│   ├── index.js                 # Local HTTP server & static dist hosting
│   ├── aiProvider.js            # Gemini/OpenAI client, timeout, redaction & EvidenceGuard hook
│   ├── analyser.js              # Transparent deterministic rule-based analyser
│   ├── conflictDetector.js      # Precision two-quote scope conflict detector
│   └── evidenceGuard.js         # Verbatim quote verification, Deliverable guard & brief builder
├── src/
│   ├── main.jsx                 # React bootstrap
│   ├── index.css                # Tailwind directives & quote highlight styles
│   ├── App.jsx                  # State, v2 API envelope handling, persistence, routing
│   ├── components/
│   │   ├── ReadinessCard.jsx    # Live expandable Brief Readiness Score card
│   │   ├── LandingPage.jsx      # SaaS homepage & illustrative preview
│   │   ├── Sidebar.jsx          # Responsive navigation drawer
│   │   ├── DashboardView.jsx    # KPIs, readiness badges & saved review history
│   │   ├── InputWorkspace.jsx   # Request editor & validation
│   │   ├── AnalysisView.jsx     # Split view, EvidenceGuard Needs Review & conflicts
│   │   ├── BriefEditorView.jsx  # Editable 11-section assumption-free brief
│   │   ├── DeliverablesView.jsx # Validated Deliverable-only checklist + Pending panel
│   │   ├── QuestionsView.jsx    # Prioritised questions + live Readiness bar
│   │   ├── AboutView.jsx        # Engine transparency, Responsible AI & data reset
│   │   ├── PrivacyModal.jsx     # Privacy & Responsible AI notice modal
│   │   ├── Badge.jsx            # Status, priority & engine badges
│   │   ├── Logo.jsx             # Brand mark
│   │   └── Toast.jsx            # Action feedback notifications
│   └── utils/
│       ├── storage.js           # localStorage persistence helpers
│       ├── formatters.js        # Text formatters for copy actions
│       ├── pdfExport.js         # Branded multi-page jsPDF generator
│       └── sampleRequests.js    # Optional user-triggered sample requests
├── tests/
│   ├── evidenceGuard.test.js    # Verbatim verification, hallucinations, deliverables, brief
│   ├── analyser.test.js         # Vague terms, missing info, conflicts, timeouts, readiness
│   └── api.test.js              # Consistent schema, CORS, rate limits, fallback safety
├── vercel.json                  # Vercel Vite build & API/SPA rewrites
├── .env.example                 # Placeholder env vars (never commit .env)
└── package.json
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** v18+ (tested on Node v26)
- **npm** v9+

### Clone & Install
```bash
git clone https://github.com/mukesh31008/BriefReady.git
cd BriefReady
npm install
```

### Run Locally
```bash
# Development (Frontend http://localhost:5173 + Backend http://localhost:3001)
npm run dev

# Or Production Build (Single server on http://localhost:3001)
npm run build
npm start
```

---

## Environment Variable Configuration

Copy `.env.example` to `.env` (`.env` is gitignored and never committed):

```env
# Optional: enable live LLM analysis (leave blank for Rule-Based Analyser)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini

# Optional server & API security settings
PORT=3001
ALLOWED_ORIGINS=http://localhost:5173,https://brief-ready-pi-six.vercel.app
RATE_LIMIT_MAX=20
RATE_LIMIT_WINDOW_MS=60000
AI_TIMEOUT_MS=15000
```

> API keys are read strictly inside `server/aiProvider.js` and are **never** exposed in frontend code or error responses.

---

## Automated Testing

Run the full automated suite (zero external network calls required):

```bash
npm test
```

Covers:
1. Exact verbatim quote verification & case-insensitive span recovery
2. Hallucinated quotation rejection into `Needs Review`
3. Deliverable consistency (`Deliverable`-only checklist generation)
4. Assumption-free backend brief generation (ignoring injected fake AI brief prose)
5. Missing information detection (sparse vs. complete briefs)
6. Vague language detection (all 11 core expressions + verbatim quotes)
7. Contradictory requirement detection with **both** quotes + zero false positives on compatible briefs
8. Malformed / incorrect AI responses & non-object JSON arrays
9. AI provider failure, `AbortController` timeout, and secret redaction
10. Brief Readiness Score calculation, disclaimer, and live updates when questions are answered
11. API security: consistent `{ ok, data/error, meta }` schema, empty/short/oversized/malformed JSON validation, CORS allowlist (`403`), rate limiting (`429`), security headers, and safe AI fallback

---

## Deploying on Vercel

1. Import `mukesh31008/BriefReady` at [vercel.com/new](https://vercel.com/new) (or run `npx vercel --prod`).
2. `vercel.json` configures Vite (`npm run build` → `dist/`) and routes `/api/*` to `api/index.js`.
3. *(Optional)* Add `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-2.5-flash` under **Settings → Environment Variables**.

---

## API Response Schema (`schema_version: "2.0"`)

Every API endpoint returns a consistent JSON envelope:

**Success:**
```json
{
  "ok": true,
  "data": { ... },
  "meta": { "schema_version": "2.0", "timestamp": "...", "engine": "AI (gemini-2.5-flash)" }
}
```

**Error:**
```json
{
  "ok": false,
  "error": { "code": "EMPTY_INPUT", "message": "Please paste a project request..." },
  "meta": { "schema_version": "2.0", "timestamp": "..." }
}
```

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service status & active analysis engine metadata |
| `POST` | `/api/analyse` | Analyses raw request with EvidenceGuard, conflict detection, and readiness score |
| `POST` | `/api/questions/regenerate` | Refreshes prioritised questions and recalculates readiness |

---

## Responsible AI Disclosure

- BriefReady **never** presents unverified claims or assumptions as confirmed requirements.
- All automated findings (whether AI-assisted or rule-based) must be reviewed by a human before sending to a client.
- When no AI API key is configured — or if an AI provider errors/times out — BriefReady transparently falls back to its deterministic **Rule-Based Analyser** and labels the output clearly.
- Do not paste passwords, payment credentials, or confidential secrets into client requests.
- MVP persistence uses browser `localStorage` only; no account or external database is required.

---

## Known Limitations

- **Serverless rate limiting:** In-memory rate limits reset on cold starts and apply per warm instance on serverless platforms (for multi-region production traffic, plug in Redis / Upstash).
- **Rule-based nuance:** The deterministic fallback excels at explicit patterns, common vague language, and high-confidence contradictions, but cannot match an LLM on nuanced implicit phrasing or non-English requests.
- **No multi-user sync:** Saved briefs are stored per browser via `localStorage` without cloud accounts or collaborative editing.
- **English-first:** Current extraction rules and question templates are written for English project requests.

---

## Development Integrity Disclosure

This project was developed for hackathon submission with transparent disclosure of AI tooling:
- Code scaffolding, technical upgrades (EvidenceGuard, scope conflict detector, readiness score, API hardening, automated tests), and documentation were built with the assistance of AI coding tools (**Google Antigravity / Gemini**), reviewed, tested, and deployed by the repository owner.
- Runtime AI analysis (when enabled via `GEMINI_API_KEY` or `OPENAI_API_KEY`) is optional, clearly badged in the UI, and strictly guarded by server-side verbatim quote verification.
- Git commit history has been preserved intact without rewriting or deleting earlier commits.

---

## License

MIT
