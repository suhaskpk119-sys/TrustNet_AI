import { Link } from 'react-router-dom';
import { ShieldCheck, Network, FileDown, Scale, Info } from 'lucide-react';

export default function About() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center">
        <span className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 items-center justify-center shadow-glow mb-5">
          <ShieldCheck size={28} className="text-navy-950" />
        </span>
        <h1 className="font-display text-3xl font-bold text-white">About TRUSTNET AI</h1>
        <p className="mt-3 text-slate-400">
          Unified Financial Fraud Prevention and Complaint Assistance Platform.
        </p>
        <p className="mt-1 text-sm text-cyan-300 font-medium">
          "Prevent Before Fraud. Investigate After Fraud. Reveal the Pattern."
        </p>
      </div>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-3">What TRUSTNET AI does</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          TRUSTNET AI connects two operations on top of one shared fraud intelligence database. <strong className="text-white">Before
          Fraud</strong> gives you preventive tools: check a UPI ID, decode a payment QR code, verify a phone number,
          inspect a website address, or analyse a suspicious message - each producing an explainable risk assessment
          based on historical reports. <strong className="text-white">After Fraud</strong> helps you register an
          incident, upload and process evidence (with OCR extraction), reconstruct a timeline, discover related
          incidents through shared identifiers, and download a complaint-assistance report.
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-3 flex items-center gap-2">
          <Network size={17} className="text-cyan-400" /> The unified intelligence engine
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Every identifier surfaced by any module - entered by users or extracted from evidence - is normalised and
          stored once, then linked to every incident that references it. A preventive check searches that same store,
          so reporting an incident strengthens future checks, and every check enriches the graph. The 3D intelligence
          graph visualises these co-occurrences so patterns become visible.
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-3 flex items-center gap-2">
          <Scale size={17} className="text-amber-300" /> Important limitations
        </h2>
        <ul className="space-y-2.5 text-sm text-slate-300">
          <li className="flex gap-2.5"><span className="text-amber-300">-</span>TRUSTNET AI is an independent prototype. It is not affiliated with, and does not receive data from, any bank, government database, police system or financial intelligence source.</li>
          <li className="flex gap-2.5"><span className="text-amber-300">-</span>Risk scores are rule-based prototype indicators, not statistically validated probabilities.</li>
          <li className="flex gap-2.5"><span className="text-amber-300">-</span>A historical report shows only that an identifier appeared in a past complaint. It never establishes who controls an identifier today, and never labels any person as a fraudster.</li>
          <li className="flex gap-2.5"><span className="text-amber-300">-</span>Extracted (OCR) information is automated and may contain errors. It is clearly separated from verified information throughout the platform.</li>
          <li className="flex gap-2.5"><span className="text-amber-300">-</span>The complaint report is an organisational aid for your review. It is not an official police complaint, FIR or government acknowledgement.</li>
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-3 flex items-center gap-2">
          <FileDown size={17} className="text-accent-violet" /> For demonstrations
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          The platform is pre-seeded with clearly fictional synthetic incidents so every feature can be demonstrated
          end-to-end: repeated identifiers, unique identifiers, and connected incident clusters. Register a new
          incident with one of the seeded identifiers to watch the graph and dashboards update live.
        </p>
        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <Link to="/before-fraud" className="btn-primary">Try a preventive check</Link>
          <Link to="/after-fraud" className="btn-secondary">Register an incident</Link>
        </div>
      </section>

      <p className="text-xs text-slate-500 flex items-start gap-2">
        <Info size={13} className="shrink-0 mt-0.5" />
        In a real emergency, contact your bank immediately and report through your country's authorised cybercrime
        reporting channels.
      </p>
    </div>
  );
}
