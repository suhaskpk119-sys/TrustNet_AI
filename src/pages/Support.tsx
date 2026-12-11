import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Mail, MapPin, Headset, ShieldAlert, Send, Loader2, FileWarning } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

type Category = 'check-help' | 'incident-help' | 'report-issue' | 'general';

const CATEGORY_LABELS: Record<Category, string> = {
  'check-help': 'Help with a preventive check',
  'incident-help': 'Help with an incident or evidence',
  'report-issue': 'Report a problem with the platform',
  general: 'General question',
};

export default function Support() {
  const { user } = useAuth();
  const toast = useToast();
  const [category, setCategory] = useState<Category>('general');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !message.trim()) {
      toast('warning', 'Please add your email and a short message.');
      return;
    }
    setBusy(true);
    try {
      // Demo support channel: no email infrastructure exists, so the note is
      // stored as a structured audit-log entry for review during the demo.
      const { error } = await supabase.from('audit_logs').insert({
        action: 'support_request',
        entity: 'support',
        details: { category, email: email.trim(), message: message.trim().slice(0, 500) },
      });
      if (error) throw error;
      toast('success', 'Message received. This demo support channel stores your note securely.');
      setMessage('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send your message. Please try again.';
      toast('error', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <span className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 items-center justify-center shadow-glow mb-5">
          <LifeBuoy size={28} className="text-navy-950" />
        </span>
        <h1 className="font-display text-3xl font-bold text-white">Support & Contact</h1>
        <p className="mt-3 text-slate-400 max-w-xl mx-auto">
          Questions about a check, an incident or the platform itself? Send a note to the TRUSTNET AI demo support
          desk and we will point you in the right direction.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {[
          { icon: Mail, title: 'Email desk', desc: 'support@trustnet-ai.demo - demo address, not monitored in real time.' },
          { icon: MapPin, title: 'Coverage', desc: 'Prototype built for demonstrations; works from anywhere with an internet connection.' },
          { icon: Headset, title: 'Response time', desc: 'Demo channel: messages are logged and reviewed during the presentation.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card p-5">
            <Icon size={20} className="text-cyan-400 mb-3" />
            <h3 className="text-sm font-semibold text-white">{title}</h3>
            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <form onSubmit={submit} className="card p-6 space-y-5">
          <div>
            <label className="label" htmlFor="support-category">What is this about?</label>
            <select
              id="support-category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="support-email">Your email</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                id="support-email"
                type="email"
                required
                className="input pl-10"
                placeholder={user?.email ?? 'you@example.com'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="support-message">Message</label>
            <textarea
              id="support-message"
              required
              rows={5}
              maxLength={500}
              className="input resize-none"
              placeholder="Describe your question. Never include passwords, OTPs, PINs or card details."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <p className="mt-1.5 text-[11px] text-slate-500">{message.length}/500 characters</p>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            {busy ? 'Sending...' : 'Send message'}
          </button>
        </form>

        <aside className="space-y-4">
          <div className="card p-5 border-amber-500/25">
            <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2">
              <ShieldAlert size={15} /> In an emergency
            </h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              TRUSTNET AI is a prototype and cannot respond to live fraud. If money has just left your account, contact
              your bank immediately and file a report through your country's authorised cybercrime channel.
            </p>
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <FileWarning size={15} className="text-accent-violet" /> Already registered an incident?
            </h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Include your incident reference when writing in, so support can find your case quickly.
            </p>
            <Link to="/incidents" className="btn-secondary mt-4 w-full text-sm">Go to incident history</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
