# Project memory

## Product intent & audience

- **TRUSTNET AI** — a fintech cybersecurity platform for checking and reporting financial fraud, built for a college hackathon presentation and live demo.
- Two core workflows sharing one database: **Before Fraud** (pre-transaction checks: UPI ID, QR code, phone, URL, message analysis) and **After Fraud** (incident registration, evidence upload with OCR, identifier extraction, timeline, PDF complaint-assistance report).
- Shared intelligence: identifiers found in incidents are matched across historical records to reveal connections ("possible shared indicators").
- Audience: hackathon judges/demo viewers; must be demo-ready with synthetic seed data out of the box.

## Brand personality & voice

- Futuristic, premium "AI-powered financial cybersecurity command centre" feel; memorable first impression.
- Professional, trustworthy, and easy to understand — disclaimers and limitations stated plainly; never claims official police/government status.
- Careful, non-accusatory language: shared identifiers indicate matches only, never guilt or coordination.

## Visual design & UX direction

- React 18 + TypeScript + Vite, Tailwind CSS, lucide-react icons, `@/` path alias, Supabase for auth/DB/RLS.
- 3D hero: interactive financial network globe (React Three Fiber + Drei, older R3F line compatible with React 18); lazy-loaded and optimized so 3D never blocks functionality.
- 3D intelligence graph page with node selection, type filters, search, legend, and empty states when no relationships exist.
- Charts (risk distribution, activity) on the dashboard from live DB data.
- UX patterns: responsive layout, smooth page transitions, toasts, loading/success/error/empty states, searchable filterable tables, accessible controls, mobile-optimized.
- Legal/disclaimer content appears in landing footer and PDF report; PDF titled "TRUSTNET AI – Complaint Assistance Report – For User Review" with timestamp, tables, page numbers, evidence filenames + verification status.

## Decisions, constraints & rationale

- Runs fully on Supabase (managed Postgres + auth + storage) instead of the originally requested Python/FastAPI backend — client-side JS handles OCR, QR parsing, PDF generation, and identifier extraction; DB accessed via Supabase client.
- 7 tables with row-level security; evidence not exposed via public URLs; uploaded files never executed; suspicious URLs not auto-opened.
- Synthetic seed data as SQL migration: 6 fictional incidents (fictional UPI IDs, phone numbers, example-domain URLs) demonstrating repeated, unique, and unmatched identifiers plus co-occurrence links; all labeled synthetic.
- Auth: Supabase-managed registration/login/sessions; passwords never stored in memory; PDF generation client-side and downloadable from incident detail page.
- Known prototype limitations: seeded incidents deletable by any signed-in user; no browser E2E testing done yet; README still pending.
- Build and typecheck both pass; avoid fake/simulated backend results — surface real limitations instead.

## Open questions & assumptions

- Whether Supabase-based architecture fully satisfies the hackathon spec's FastAPI/SQLAlchemy stack requirement — confirm with user/judges.
- Production hardening (admin-only deletion of seeds, rate limits, CSRF specifics, file-upload edge cases) documented but not implemented; needs a security checklist before real deployment.
- OCR quality/limits for varied evidence formats (images, PDFs, text/CSV) unverified in real browser usage.
- Full end-to-end flow (register incident → upload → analyze → graph → PDF) not yet clicked through; verify in a live session.