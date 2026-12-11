import { Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ScanQrCode,
  Smartphone,
  Globe2,
  MessageSquareWarning,
  FileWarning,
  Upload,
  ScanText,
  History,
  FileDown,
  Network,
  ArrowRight,
  CheckCircle2,
  Search,
  FileSearch,
  Share2,
} from 'lucide-react';
import { TiltCard } from '@/components/TiltCard';
import { PageScene } from '@/components/scenes/PageScene';

function GlobeFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-40 h-40 rounded-full border border-cyan-500/30 animate-pulse-slow" />
    </div>
  );
}

const BEFORE_FEATURES = [
  { icon: CheckCircle2, title: 'UPI ID checking', desc: 'Validate structure and search historical reports before you pay.' },
  { icon: ScanQrCode, title: 'QR scanning', desc: 'Decode payment QR images and inspect the payee details safely.' },
  { icon: Smartphone, title: 'Phone checking', desc: 'See whether a number appears in previously reported incidents.' },
  { icon: Globe2, title: 'Website risk analysis', desc: 'Detect suspicious URL structures without visiting the site.' },
  { icon: MessageSquareWarning, title: 'Message detection', desc: 'Paste suspicious messages and see the tactics they use.' },
];

const AFTER_FEATURES = [
  { icon: FileWarning, title: 'Incident registration', desc: 'Record what happened in a structured, report-ready form.' },
  { icon: Upload, title: 'Evidence uploads', desc: 'Attach screenshots and documents to a secure evidence index.' },
  { icon: ScanText, title: 'OCR extraction', desc: 'Pull UPI IDs, phone numbers, dates and amounts out of images.' },
  { icon: History, title: 'Incident timeline', desc: 'Reconstruct the sequence of events from your records.' },
  { icon: FileDown, title: 'Complaint report', desc: 'Download an organised PDF to support your official complaint.' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-navy-900 grid-bg overflow-x-hidden">
      {/* Nav */}
      <header className="sticky top-0 z-40 glass-strong border-b border-white/10">
        <div className="section-pad h-16 max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-sky-600 flex items-center justify-center shadow-glow-sm">
              <ShieldCheck size={20} className="text-navy-950" />
            </span>
            <span className="font-display font-bold text-white text-lg tracking-tight">
              TRUSTNET <span className="text-cyan-400">AI</span>
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <a href="#overview" className="hover:text-white transition-colors">Overview</a>
            <a href="#before" className="hover:text-white transition-colors">Before Fraud</a>
            <a href="#after" className="hover:text-white transition-colors">After Fraud</a>
            <a href="#engine" className="hover:text-white transition-colors">Intelligence Engine</a>
            <a href="#how" className="hover:text-white transition-colors">How it works</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost">Sign in</Link>
            <Link to="/login?mode=register" className="btn-primary">Get Started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-8 items-center section-pad pt-14 pb-20 lg:py-24">
          <div className="text-center lg:text-left">
            <span className="chip border-cyan-500/40 bg-cyan-500/10 text-cyan-300 mb-6">
              <ShieldCheck size={12} /> Unified Financial Fraud Prevention & Complaint Assistance
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.15] text-balance">
              Stay One Step Ahead of <span className="text-gradient">Financial Fraud.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-400 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              An intelligent financial security platform that helps prevent suspicious transactions, analyse digital
              evidence, and uncover connections across reported incidents.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Link to="/login?mode=register" className="btn-primary !px-6 !py-3 text-base">
                Explore Fraud Intelligence <ArrowRight size={17} />
              </Link>
              <Link to="/login?mode=register" className="btn-secondary !px-6 !py-3 text-base">
                Get Started
              </Link>
            </div>
            <p className="mt-6 text-xs text-slate-500">
              "Prevent Before Fraud. Investigate After Fraud. Reveal the Pattern."
            </p>
          </div>

          <div className="relative h-[380px] sm:h-[460px] lg:h-[560px]">
            <Suspense fallback={<GlobeFallback />}>
              <div className="absolute inset-0 -z-10">
                <PageScene kind="home" />
              </div>
            </Suspense>
            <div className="absolute top-6 left-2 sm:left-6 glass rounded-xl px-3.5 py-2.5 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Fraud detection</p>
              <p className="text-sm font-semibold text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Pattern engine active
              </p>
            </div>
            <div className="absolute bottom-8 right-2 sm:right-6 glass rounded-xl px-3.5 py-2.5 animate-slide-up" style={{ animationDelay: '400ms' }}>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Network signal</p>
              <p className="text-sm font-semibold text-cyan-300">Shared identifier linking</p>
            </div>
            <div className="absolute top-1/2 -translate-y-1/2 right-0 sm:right-2 hidden xl:block glass rounded-xl px-3.5 py-2.5 animate-slide-up" style={{ animationDelay: '600ms' }}>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Security status</p>
              <p className="text-sm font-semibold text-white">Intelligence core online</p>
            </div>
          </div>
        </div>
      </section>

      {/* Overview */}
      <section id="overview" className="section-pad py-16 max-w-7xl mx-auto">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-bold text-white">One platform. Two moments that matter.</h2>
          <p className="mt-4 text-slate-400 leading-relaxed">
            Financial fraud has two critical moments: the seconds before money leaves your account, and the confusing
            days after. TRUSTNET AI is built around both. A preventive intelligence module helps you question
            suspicious payment requests before you act. An investigation module helps you organise evidence and prepare
            a complaint after something went wrong. Both run on one shared fraud intelligence database, so every report
            makes every other check smarter.
          </p>
        </div>
        <div className="mt-10 grid sm:grid-cols-3 gap-4">
          {[
            { k: 'Prevent', v: 'Check identifiers before you pay', i: Search },
            { k: 'Investigate', v: 'Register incidents and organise evidence', i: FileSearch },
            { k: 'Reveal', v: 'See shared patterns across incidents', i: Share2 },
          ].map(({ k, v, i: Icon }) => (
            <TiltCard key={k}>
              <div className="card p-6 h-full">
                <Icon size={22} className="text-cyan-400 mb-3" />
                <h3 className="font-display font-semibold text-white">{k}</h3>
                <p className="mt-1.5 text-sm text-slate-400">{v}</p>
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Before Fraud */}
      <section id="before" className="section-pad py-16 max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <span className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
            <ShieldCheck size={20} className="text-cyan-400" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-wider text-cyan-400">Before fraud</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Preventive financial intelligence</h2>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {BEFORE_FEATURES.map(({ icon: Icon, title, desc }) => (
            <TiltCard key={title} maxTilt={8}>
              <div className="card p-5 h-full hover:border-cyan-500/30 transition-colors">
                <Icon size={20} className="text-cyan-400 mb-3" />
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* After Fraud */}
      <section id="after" className="section-pad py-16 max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <span className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            <FileWarning size={20} className="text-accent-violet" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-wider text-accent-violet">After fraud</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Evidence analysis & complaint assistance</h2>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {AFTER_FEATURES.map(({ icon: Icon, title, desc }) => (
            <TiltCard key={title} maxTilt={8}>
              <div className="card p-5 h-full hover:border-violet-500/30 transition-colors">
                <Icon size={20} className="text-accent-violet mb-3" />
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Unified Intelligence Engine */}
      <section id="engine" className="section-pad py-16 max-w-7xl mx-auto">
        <div className="card p-8 lg:p-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-violet-500/5" />
          <div className="relative grid lg:grid-cols-[1fr_auto_1fr] gap-8 items-center">
            <div className="text-center lg:text-left">
              <span className="chip border-cyan-500/40 bg-cyan-500/10 text-cyan-300">Before Fraud</span>
              <h3 className="mt-3 font-display text-xl font-semibold text-white">Check before you pay</h3>
              <p className="mt-2 text-sm text-slate-400">UPI IDs, QR codes, phone numbers, websites and messages are analysed against recorded history.</p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/40 flex items-center justify-center shadow-glow">
                <Network size={34} className="text-cyan-300" />
              </div>
              <p className="text-xs uppercase tracking-widest text-slate-400">Shared intelligence database</p>
            </div>
            <div className="text-center lg:text-right">
              <span className="chip border-violet-500/40 bg-violet-500/10 text-accent-violet">After Fraud</span>
              <h3 className="mt-3 font-display text-xl font-semibold text-white">Report after it happens</h3>
              <p className="mt-2 text-sm text-slate-400">Registered incidents and extracted evidence flow back into the same database, strengthening every future check.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="section-pad py-16 max-w-7xl mx-auto">
        <h2 className="font-display text-3xl font-bold text-white text-center">How it works</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-px bg-gradient-to-r from-cyan-500/40 via-cyan-400/60 to-violet-500/40" />
          {[
            { n: '1', t: 'Check suspicious indicators', d: 'Run a UPI ID, phone number, website or message through the preventive analysis engine before money moves.' },
            { n: '2', t: 'Report and analyse incidents', d: 'Register what happened, upload evidence, and let OCR pull out identifiers, dates and amounts.' },
            { n: '3', t: 'Reveal connections', d: 'The intelligence graph links incidents that share identifiers, so patterns become visible.' },
          ].map(({ n, t, d }, idx) => (
            <div key={n} className="relative card p-6 text-center" style={{ animation: `slideUp 0.5s ease-out ${idx * 120}ms both` }}>
              <span className="inline-flex w-12 h-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 items-center justify-center font-display font-bold text-navy-950 text-lg shadow-glow-sm relative z-10">
                {n}
              </span>
              <h3 className="mt-4 font-display font-semibold text-white">{t}</h3>
              <p className="mt-2 text-sm text-slate-400">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why */}
      <section className="section-pad py-16 max-w-7xl mx-auto">
        <h2 className="font-display text-3xl font-bold text-white text-center">Why TRUSTNET AI</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { t: 'Explainable risk assessment', d: 'Every score shows the exact factors and weights behind it.' },
            { t: 'Unified intelligence', d: 'Prevention and investigation share one database.' },
            { t: 'Evidence organisation', d: 'Files, extractions and timelines kept per incident.' },
            { t: 'Visual relationship analysis', d: 'An interactive 3D graph reveals shared indicators.' },
            { t: 'Complaint assistance', d: 'A ready-to-review PDF supports your official complaint.' },
          ].map(({ t, d }) => (
            <div key={t} className="card p-5">
              <CheckCircle2 size={18} className="text-emerald-400 mb-3" />
              <h3 className="text-sm font-semibold text-white">{t}</h3>
              <p className="mt-1.5 text-xs text-slate-400">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="section-pad py-20 max-w-7xl mx-auto text-center">
        <h2 className="font-display text-3xl font-bold text-white">Ready to see the pattern?</h2>
        <p className="mt-3 text-slate-400 max-w-xl mx-auto">
          Create a free account to run checks, register incidents and explore the intelligence graph.
        </p>
        <Link to="/login?mode=register" className="btn-primary mt-8 !px-8 !py-3 text-base">
          Explore Fraud Intelligence <ArrowRight size={17} />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="section-pad py-10 max-w-7xl mx-auto grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck size={18} className="text-cyan-400" />
              <span className="font-display font-bold text-white">TRUSTNET AI</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Unified Financial Fraud Prevention and Complaint Assistance Platform. An independent prototype project.
              Not affiliated with any bank, government database, police system or financial intelligence source.
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 mb-3">Platform</p>
            <ul className="space-y-2 text-slate-400">
              <li><Link to="/login" className="hover:text-cyan-300">Sign in</Link></li>
              <li><Link to="/login?mode=register" className="hover:text-cyan-300">Create account</Link></li>
              <li><a href="#before" className="hover:text-cyan-300">Before Fraud</a></li>
              <li><a href="#after" className="hover:text-cyan-300">After Fraud</a></li>
            </ul>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 mb-3">Important</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              TRUSTNET AI provides decision-support only. Risk scores are prototype indicators, not certified
              assessments. In an emergency, contact your bank and your national cybercrime reporting channel directly.
            </p>
          </div>
        </div>
        <div className="border-t border-white/5 py-4 text-center text-xs text-slate-600">
          TRUSTNET AI - "Prevent Before Fraud. Investigate After Fraud. Reveal the Pattern."
        </div>
      </footer>
    </div>
  );
}
