# BriefReady — AI-Powered Project Brief Reviewer

> **Turn Unclear Requests Into Clear Project Briefs.**

BriefReady is a modern, full-stack web application designed for freelancers, developers, designers, and small teams. It analyses raw client project requests (emails, chats, discovery notes) and converts them into **structured, evidence-based, editable project briefs** — without making silent assumptions.

**Core principle:** *Never present assumptions as confirmed requirements. Clearly distinguish between **Confirmed** information, **Unclear** statements, and **Missing** information.*

---

## Problem Statement

Clients frequently send incomplete or ambiguous project requests such as:

> *"Build a modern website for a restaurant quickly. Include online booking and a menu page. I will provide the logo."*

Without a structured review process, teams guess what *"modern"* means, miss unstated budget or hosting ownership, underestimate page counts, or miss conflicting constraints — leading to scope creep, missed deadlines, and costly rework.

BriefReady solves this by extracting only explicitly stated facts (backed by exact verbatim quotes), surfacing ambiguity and conflicts, flagging missing decisions, and generating an editable, assumption-free project brief alongside prioritised client clarification questions.

---

## Features & Functionalities

- **Landing Page**: Minimal navy/indigo SaaS homepage with an illustrative dashboard preview, three-step workflow, benefits, feature highlights, and privacy modal.
- **Project Input Dashboard**: Large request editor with live word/character counter, clear action, validation (empty, short, and long inputs), loading states, and optional one-click test request chips.
- **Evidence-Based Requirement Classification**: Side-by-side split view showing the original request on the left and structured analysis on the right:
  - **Confirmed** (green) — requirement, exact verbatim quote, and category (*Deliverable*, *Feature*, *Responsibility*, *Constraint*, or *Deadline*).
  - **Unclear** (amber) — statement, exact quote, and why clarification is required.
  - **Missing** (red/orange) — critical details explicitly absent from the request.
  - Clicking any card highlights its supporting quotation inside the original text.
- **Smart Ambiguity & Conflict Detection**: Flags vague language (`modern`, `simple`, `user-friendly`, `professional`, `attractive`, `fast`, `quickly`, `ASAP`, `easy to use`, `fully functional`, `high quality`, etc.), underspecified feature scope (e.g., online booking, payments, auth, dashboards), and contradictory constraints.
- **Editable 11-Section Project Brief Generator**:
  1. Project Overview
  2. Project Objectives
  3. Confirmed Deliverables
  4. Confirmed Features
  5. Design Requirements
  6. Technical Requirements
  7. Client Responsibilities
  8. Developer Responsibilities
  9. Timeline and Deadlines
  10. Acceptance Criteria
  11. Items To Be Confirmed
  - Unspecified fields strictly remain `"To be confirmed"`. Full-brief and per-section editing save automatically to browser `localStorage`.
- **Interactive Deliverables Checklist**: Check/uncheck, add, inline-edit, and delete confirmed deliverables, kept strictly separate from **Pending Confirmation** items (with a user-controlled *Mark Confirmed* promotion button).
- **Prioritised Client Clarification Questions**: Grouped into **High / Medium / Low Priority** based on impact to scope, cost, timeline, and delivery. Includes *Copy Individual*, *Copy All*, *Regenerate Questions*, and *Mark Answered*.
- **Copy & PDF Export**: One-click copy for Original Request, Project Brief, Deliverables Checklist, Clarification Questions, and Complete Analysis, plus branded multi-page PDF export using `jsPDF`.
- **Workspace Dashboard & History**: Tracks total analyses, confirmed requirements, unresolved items, and most recent analysis via browser `localStorage` — no account or login required.
- **Transparent AI & Responsible Fallback**: Uses a server-side LLM (`GEMINI_API_KEY` or `OPENAI_API_KEY`) with strict JSON validation and verbatim quote verification when configured. When no API key is set, BriefReady transparently runs its deterministic rule-based analyser and clearly labels every result as **`Rule-Based Analyser`**.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6 |
| Styling | Tailwind CSS 3, Plus Jakarta Sans, Inter, JetBrains Mono |
| Icons | Lucide React |
| Backend | Node.js, Express 4 |
| AI Integration (optional) | Google Gemini API or OpenAI API (server-side only) |
| Fallback Engine | Custom deterministic rule-based NLP analyser (`server/analyser.js`) |
| Persistence (MVP) | Browser `localStorage` |
| PDF Generation | `jsPDF` |

---

## Project Architecture

```text
BriefReady/
├── index.html                  # App entry & Google Fonts
├── package.json                # Scripts & dependencies
├── vite.config.js              # Vite config + /api proxy to Express
├── tailwind.config.js          # Theme tokens (navy/indigo palette, typography)
├── postcss.config.js           # PostCSS plugins
├── .env.example                # Placeholder environment variables (no secrets)
├── .gitignore                  # Excludes node_modules, dist, .env, logs
├── scripts/
│   └── dev.js                  # Starts backend + Vite dev server together
├── api/
│   └── index.js                # Vercel serverless Express entry point
├── vercel.json                 # Vercel build & SPA/API rewrite config
├── server/
│   ├── app.js                  # Shared Express app factory (/api routes)
│   ├── index.js                # Local Express server & static dist host
│   ├── aiProvider.js           # Optional Gemini/OpenAI integration + quote verifier
│   └── analyser.js             # Transparent rule-based fallback analyser
└── src/
    ├── main.jsx                # React bootstrap
    ├── index.css               # Tailwind directives & quote highlight styles
    ├── App.jsx                 # Routing, state, persistence, API orchestration
    ├── components/
    │   ├── LandingPage.jsx     # SaaS homepage & illustrative preview
    │   ├── Sidebar.jsx         # Responsive navigation drawer
    │   ├── DashboardView.jsx   # KPIs & saved review history
    │   ├── InputWorkspace.jsx  # Request input editor & validation
    │   ├── AnalysisView.jsx    # Split view, evidence links, ambiguity & conflicts
    │   ├── BriefEditorView.jsx # Editable 11-section assumption-free brief
    │   ├── DeliverablesView.jsx# Checklist + Pending Confirmation section
    │   ├── QuestionsView.jsx   # Prioritised questions & regeneration
    │   ├── AboutView.jsx       # Engine transparency, Responsible AI & data reset
    │   ├── PrivacyModal.jsx    # Privacy & Responsible AI modal
    │   ├── Badge.jsx           # Semantic status, priority & engine badges
    │   ├── Logo.jsx            # Brand mark
    │   └── Toast.jsx           # Copy/save/export notifications
    └── utils/
        ├── storage.js          # localStorage helpers
        ├── formatters.js       # Brief/checklist/question copy formatters
        ├── pdfExport.js        # Branded multi-page jsPDF generator
        └── sampleRequests.js   # Optional user-triggered example requests
```

---

## Installation Instructions

### Prerequisites
- **Node.js** v18 or higher (tested on Node v26)
- **npm** v9 or higher

### Clone & Install
```bash
git clone https://github.com/mukesh31008/BriefReady.git
cd BriefReady
npm install
```

---

## Running Locally

### Development Mode (Frontend + Backend)
```bash
npm run dev
```
- Frontend: `http://localhost:5173` (proxies `/api` to backend)
- Backend API: `http://localhost:3001`

### Production Build (Single Server)
```bash
npm run build
npm start
```
Then open `http://localhost:3001`.

---

## Environment Variable Setup

No API key is required to run BriefReady — out of the box it transparently uses its deterministic **Rule-Based Analyser**.

To enable live AI analysis, copy `.env.example` to `.env` and set **one** provider key:

```bash
cp .env.example .env
```

```env
# Option 1: Google Gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Option 2: OpenAI
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini

# Server port
PORT=3001
```

> **Security:** `.env` is ignored by `.gitignore`. API keys are read strictly inside the Node.js Express server (`server/aiProvider.js`) and are **never** exposed in frontend code.

---

## Deploying on Vercel

BriefReady ships with `vercel.json` and `api/index.js` (wrapping the same Express app used locally):

1. Go to [vercel.com/new](https://vercel.com/new) and import `mukesh31008/BriefReady`.
2. Vercel auto-detects Vite (`npm run build` → `dist/`) and `/api/index.js`.
3. *(Optional)* Under **Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google AI Studio key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
4. Click **Deploy**. Every push to `main` redeploys automatically.

---

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Returns server status and active analysis engine metadata (never leaks keys) |
| `POST` | `/api/analyse` | Analyses a raw project request and returns structured JSON |
| `POST` | `/api/questions/regenerate` | Generates refreshed, prioritised clarification questions |

---

## Screenshots

Screenshots can be added to a `docs/screenshots/` folder after running the app locally and inspecting:
1. Landing page & illustrative dashboard preview
2. Split-view analysis with interactive evidence highlighting
3. Editable 11-section project brief
4. Deliverables checklist & Pending Confirmation panel
5. Prioritised client clarification questions & exported PDF

---

## Future Improvements

- Optional cloud sync and team workspaces with role-based sharing links.
- Direct email / Slack / Notion brief import and webhook integrations.
- Client-side shareable portal where clients can answer clarification questions directly and update the brief status.
- Multi-language request analysis and brief generation.
- Customisable brief templates by discipline (Web Development, Mobile App, Branding, UI/UX, Marketing).
- Automated regression test suite covering LLM prompt schemas and UI end-to-end flows.

---

## Responsible AI & Privacy

- Automated findings should always be reviewed before sending to a client.
- Evidence quotations are verified verbatim against the original input.
- Never paste passwords, tokens, or sensitive credentials into project requests.
- In the MVP, all saved analyses stay strictly in your browser's `localStorage`.

---

## License

MIT
