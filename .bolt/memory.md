# Project memory

## Product intent & audience

- **TRUSTNET AI** — fintech cybersecurity platform for checking and reporting financial fraud, built for a college hackathon demo; must be demo-ready with synthetic seed data.
- Two core workflows sharing one database: **Before Fraud** (UPI ID, QR code, phone, URL, message checks) and **After Fraud** (incident registration, evidence upload with OCR, identifier extraction, timeline, PDF complaint-assistance report).
- Shared intelligence: identifiers matched across incidents reveal connections ("possible shared indicators"), always labeled synthetic.
- New **Support/Contact page** with contact form (category, email, message) and emergency-fraud guidance, linked in top nav.

## Brand personality & voice

- Futuristic, premium "AI-powered financial cybersecurity command centre"; trustworthy, plain about limitations, never claims official police/government status.
- Non-accusatory language: identifier matches indicate similarity only, never guilt.
- User explicitly rejected earlier visuals as "childish"; the bar is premium/enterprise/cinematic — realistic proportions, no bouncing/spinning `Float` motion, no oversized glow, no flat illustration look.

## Visual design & UX direction

- React 18 + TypeScript + Vite, Tailwind, lucide-react, `@/` alias, Supabase auth/DB/storage, Framer Motion page transitions, React Three Fiber + Drei for 3D.
- **Moodboard-driven page scene system** (`PageScene` lazy loader, one unique scene per route, upgraded to cinematic quality):
  - Home: rotating cyber globe + metallic shield crest (cyan keyway) + holographic AI-brain neural core, spotlight lighting.
  - Before Fraud (Scanner): realistic glass/metal smartphone, laser QR scan, particle burst into analysis system, holographic result cards; camera-driven sway replaces playful floating.
  - After Fraud (Forensics): folders, receipts, message envelopes drift into central AI forensic core and fade as "analysed"; timeline forms below.
  - Dashboard: own scene — rotating metallic database core with holographic bands, red suspicious / blue entity identifier nodes, animated connection lines (separated from Case Details network scene; network canvas lifecycle bug fixed).
  - Case Details (Investigation): case file, clickable holographic evidence cards, scan beam, magnifier, studio lighting rig.
  - Login (Gateway): metallic shield with machined central lock, two counter-rotating gyroscopic holographic rings, slow-spiralling auth particles.
  - Support: holographic envelope (lifting flap), pulsing location pin, metallic headset.
- Quality rules now enforced: no `Float` toy-bounce, cinematic three-point/rim lighting, depth fog, subtle camera motion; moodboard used as visual reference only, never rendered as a background image.
- Scenes: pointer-events disabled behind content (except intentionally clickable demo nodes), reduced particle counts on mobile, static-grid fallback for reduced-motion users, glassmorphism panels.
- Palette: deep navy/black atmosphere, electric blue/cyan highlights, red for suspicious activity — consistent so pages feel like "rooms in one universe."
- UX patterns: responsive layout, toasts, loading/success/error/empty states, searchable filterable tables, accessible controls; PDF report titled "TRUSTNET AI – Complaint Assistance Report – For User Review."

## Decisions, constraints & rationale

- Supabase replaces originally requested Python/FastAPI backend; OCR, QR parsing, PDF generation, identifier extraction all client-side.
- 7 tables with RLS; evidence not public; uploads never executed; suspicious URLs not auto-opened. Auth via Supabase sessions; credentials never stored in project memory.
- Seed data as SQL migration: 6 fictional incidents demonstrating repeated/unique/unmatched identifiers plus co-occurrence links; all demo 3D visuals use clearly labeled synthetic data.
- Avoided `require('three')` (ESM incompatibility); use proper THREE imports. Watch ref typing on scene lights (use `PointLight`).
- Moodboard upgrade kept all existing functionality (Supabase, auth, QR decode, uploads, charts, PDF) and reused/upgraded existing scene components rather than rebuilding.
- Known limitations: seeded incidents deletable by any signed-in user; no E2E testing; README pending.

## Open questions & assumptions

- Whether Supabase architecture satisfies the hackathon spec's FastAPI/SQLAlchemy requirement — confirm with user/judges.
- 3D scenes verified via code review + typecheck/build only — user should scroll every route in browser preview; per-page visual tuning expected (mobile particle counts, transition smoothness, WebGL load).
- Production hardening (admin-only deletion, rate limits, upload edge cases) documented but unimplemented.
- OCR quality across varied evidence formats unverified in real usage.