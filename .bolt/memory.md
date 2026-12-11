# Project memory

## Product intent & audience

- **TRUSTNET AI** — fintech cybersecurity platform for checking and reporting financial fraud, built for a college hackathon demo; must be demo-ready with synthetic seed data.
- Two core workflows sharing one database: **Before Fraud** (UPI ID, QR code, phone, URL, message checks) and **After Fraud** (incident registration, evidence upload with OCR, identifier extraction, timeline, PDF complaint-assistance report).
- Shared intelligence: identifiers matched across incidents reveal connections ("possible shared indicators"), always labeled synthetic.

## Brand personality & voice

- Futuristic, premium "AI-powered financial cybersecurity command centre"; trustworthy, plain about limitations, never claims official police/government status.
- Non-accusatory language: identifier matches indicate similarity only, never guilt.

## Visual design & UX direction

- React 18 + TypeScript + Vite, Tailwind, lucide-react, `@/` alias, Supabase auth/DB/storage, Framer Motion for page transitions.
- **Page-specific 3D background system** (React Three Fiber + Drei): a shared `PageScene` loader lazy-loads exactly one unique scene per route — Home (rotating digital Earth, blue network nodes, red threat markers with scanning rings, data particles), Login/Registration (3D shield + rotating rings + auth particles + portal), Before Fraud (floating smartphone with holographic QR, laser scan, particle dissolve, floating UPI cards, ~8s loop), After Fraud (evidence docs drifting into central AI analysis core, forming timeline), Incident details (floating case file, clickable holographic evidence cards, scan beam, roaming magnifying glass, relationship lines), Dashboard/Graph (interactive 3D fraud network — red suspicious vs blue entity nodes, clickable nodes showing labeled fictional demo cases, data streams). Old single globe component removed.
- Scenes: pointer-events disabled behind content (except intentionally clickable demo nodes), reduced particle counts on mobile, static-grid fallback for reduced-motion users, cross-page transitions via Framer Motion; glassmorphism panels reveal the 3D scene.
- Design language: dark navy/black atmosphere, electric blue, cyan, violet, red highlights; shared across all scenes so pages feel like distinct "rooms in one universe."
- UX patterns: responsive layout, toasts, loading/success/error/empty states, searchable filterable tables, accessible controls; PDF report titled "TRUSTNET AI – Complaint Assistance Report – For User Review."

## Decisions, constraints & rationale

- Supabase replaces originally requested Python/FastAPI backend; OCR, QR parsing, PDF generation, identifier extraction all client-side.
- 7 tables with RLS; evidence not public; uploads never executed; suspicious URLs not auto-opened. Auth via Supabase sessions; passwords never held in memory.
- Seed data as SQL migration: 6 fictional incidents demonstrating repeated/unique/unmatched identifiers plus co-occurrence links; all demo 3D visuals also use clearly labeled synthetic data.
- Typecheck and build pass after the 3D scenes work; avoided `require('three')` (ESM incompatibility) in favor of proper THREE imports.
- Known limitations: seeded incidents deletable by any signed-in user; 3D scenes verified by build only, not visually in a browser; no E2E testing; README pending.

## Open questions & assumptions

- Whether Supabase architecture satisfies the hackathon spec's FastAPI/SQLAlchemy requirement — confirm with user/judges.
- Visual quality/performance of the six 3D scenes unverified in a live browser (mobile particle counts, transition smoothness, WebGL load) — needs a scroll-through review.
- Production hardening (admin-only deletion, rate limits, upload edge cases) documented but unimplemented.
- OCR quality across varied evidence formats unverified in real usage.