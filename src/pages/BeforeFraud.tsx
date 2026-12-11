import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ScanQrCode,
  Upload,
  Loader2,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { decodeQrImage, parseQrPayload } from '@/lib/evidence';
import { checkUpi, checkPhone, checkUrl } from '@/lib/intelligence';
import { normalizeUpi, normalizePhone, normalizeUrl } from '@/lib/identifiers';
import { analyzeMessage } from '@/lib/riskEngine';
import type { RiskResult } from '@/lib/types';
import { RiskResultCard } from '@/components/RiskResultCard';
import { useToast } from '@/components/Toast';

const TABS = [
  { id: 'upi', label: 'UPI ID Checker' },
  { id: 'qr', label: 'QR Scanner' },
  { id: 'phone', label: 'Phone Checker' },
  { id: 'url', label: 'URL Checker' },
  { id: 'message', label: 'Message Analyzer' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function CheckForm({
  placeholder,
  hint,
  cta,
  onCheck,
}: {
  placeholder: string;
  hint: string;
  cta: string;
  onCheck: (value: string) => Promise<RiskResult>;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RiskResult | null>(null);
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      setResult(await onCheck(value));
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'The check failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="card p-6">
        <label className="label" htmlFor="check-input">{placeholder}</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="check-input"
            className="input font-mono"
            placeholder={placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button type="submit" disabled={busy} className="btn-primary shrink-0">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ShieldAlert size={15} />}
            {busy ? 'Checking...' : cta}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500 flex items-start gap-1.5">
          <Info size={13} className="shrink-0 mt-0.5" /> {hint}
        </p>
      </form>
      {busy && (
        <div className="card p-6 flex items-center gap-3 text-sm text-slate-400">
          <Loader2 size={16} className="animate-spin text-cyan-400" /> Searching historical incident records...
        </div>
      )}
      {result && <RiskResultCard result={result} />}
    </div>
  );
}

function UpiChecker() {
  return (
    <CheckForm
      placeholder="name@bank"
      hint="The UPI ID is validated, normalised (lowercase), and searched against all reported incidents in the shared database."
      cta="Check UPI ID"
      onCheck={async (v) => (await checkUpi(v)).result}
    />
  );
}

function PhoneChecker() {
  return (
    <CheckForm
      placeholder="9876543210"
      hint="Numbers are normalised (spaces, dashes and +91 removed). A historical report does not establish the current subscriber's identity or responsibility."
      cta="Check Number"
      onCheck={async (v) => (await checkPhone(v)).result}
    />
  );
}

function UrlChecker() {
  return (
    <CheckForm
      placeholder="example.com/pay"
      hint="The site is never visited. Only the address structure is analysed and matched against historical reports."
      cta="Check URL"
      onCheck={async (v) => (await checkUrl(v)).result}
    />
  );
}

interface QrDecoded {
  payload: ReturnType<typeof parseQrPayload>;
  riskResult: RiskResult | null;
}

function QrScanner() {
  const [busy, setBusy] = useState(false);
  const [decoded, setDecoded] = useState<QrDecoded | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setDecoded(null);
    setPreview(URL.createObjectURL(file));
    try {
      const { text, error } = await decodeQrImage(file);
      if (error || !text) {
        toast('warning', error ?? 'No QR code found.');
        return;
      }
      const payload = parseQrPayload(text);
      let riskResult: RiskResult | null = null;
      if (payload.isUpiUri && payload.pa) {
        const { result } = await checkUpi(payload.pa);
        riskResult = result;
      }
      setDecoded({ payload, riskResult });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not read this image.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const rows: [string, string | undefined][] = decoded
    ? [
        ['Payee UPI ID (pa)', decoded.payload.pa],
        ['Payee name (pn)', decoded.payload.pn],
        ['Amount (am)', decoded.payload.am],
        ['Currency (cu)', decoded.payload.cu],
        ['Note (tn)', decoded.payload.tn],
      ].filter(([, v]) => v) as [string, string][]
    : [];

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <label className="label">Upload a QR code image</label>
        <label
          htmlFor="qr-upload"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-white/15 hover:border-cyan-500/50 bg-navy-900/50 px-6 py-10 text-center cursor-pointer transition-colors"
        >
          {preview ? (
            <img src={preview} alt="Uploaded QR" className="w-28 h-28 rounded-lg object-contain bg-white p-1" />
          ) : (
            <Upload size={26} className="text-slate-500" />
          )}
          <span className="text-sm text-slate-300">{busy ? 'Scanning...' : 'Click to choose a PNG or JPG containing a QR code'}</span>
          <span className="text-xs text-slate-500">The QR is decoded locally. Nothing is opened or paid automatically.</span>
        </label>
        <input
          id="qr-upload"
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          onChange={onFile}
          disabled={busy}
        />
        {busy && (
          <p className="mt-4 text-sm text-slate-400 flex items-center gap-2">
            <Loader2 size={14} className="animate-spin text-cyan-400" /> Decoding QR code...
          </p>
        )}
      </div>

      {decoded && (
        <div className="card p-6 animate-fade-in">
          <div className="flex items-center gap-2 mb-4">
            <ScanQrCode size={18} className="text-cyan-400" />
            <h3 className="font-display font-semibold text-white">Decoded QR content</h3>
            <span className={`chip ml-auto ${decoded.payload.isUpiUri ? 'border-emerald-400/40 text-emerald-300' : 'border-amber-400/40 text-amber-300'}`}>
              {decoded.payload.isUpiUri ? 'UPI payment URI' : 'Not a UPI payment URI'}
            </span>
          </div>
          {decoded.payload.isUpiUri ? (
            <div className="overflow-x-auto rounded-lg border border-white/10 mb-4">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-white/5">
                  {rows.map(([k, v]) => (
                    <tr key={k}>
                      <td className="px-4 py-2.5 text-slate-400 w-1/3">{k}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-200 break-all">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mb-4">
              <p className="text-sm text-slate-400">
                This QR code does not contain a UPI payment URI. Its raw content is shown below and was not opened.
              </p>
              <p className="mt-2 rounded-lg bg-navy-900/80 border border-white/10 p-3 text-xs font-mono text-slate-300 break-all">
                {decoded.payload.url ?? decoded.payload.raw}
              </p>
            </div>
          )}
          <p className="text-xs text-slate-500">
            TRUSTNET AI never opens decoded URLs or initiates payments. Always verify the payee in your payment app
            yourself.
          </p>
        </div>
      )}

      {decoded?.riskResult && <RiskResultCard result={decoded.riskResult} />}
    </div>
  );
}

function MessageAnalyzer() {
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReturnType<typeof analyzeMessage> | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 10) {
      setResult(null);
      return;
    }
    setResult(analyzeMessage(text));
  };

  const colorFor = (score: number) =>
    score >= 80 ? '#f87171' : score >= 60 ? '#fb923c' : score >= 30 ? '#fbbf24' : '#34d399';

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="card p-6">
        <label className="label" htmlFor="msg">Paste the suspicious message (SMS, email, WhatsApp...)</label>
        <textarea
          id="msg"
          rows={6}
          className="input resize-y font-mono text-xs"
          placeholder="Paste the full message text here. Do not click any links it contains."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn-primary mt-4">
          <ShieldAlert size={15} /> Analyse message
        </button>
      </form>

      {result && (
        <div className="card overflow-hidden animate-fade-in">
          <div className="p-6 border-b border-white/10" style={{ background: `linear-gradient(135deg, ${colorFor(result.score)}14, transparent 60%)` }}>
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center border" style={{ borderColor: `${colorFor(result.score)}55`, background: `${colorFor(result.score)}12` }}>
                <span className="text-2xl font-display font-bold" style={{ color: colorFor(result.score) }}>{result.score}</span>
                <span className="text-[10px] text-slate-400">/ 100</span>
              </div>
              <div>
                <p className="text-lg font-display font-semibold text-white">{result.category} RISK</p>
                <p className="text-sm text-slate-400">
                  {result.indicators.length === 0
                    ? 'No suspicious indicators found. This does not mean the message is safe - when unsure, verify through official channels.'
                    : `${result.indicators.length} indicator pattern(s) detected in the message.`}
                </p>
              </div>
            </div>
          </div>
          {result.indicators.length > 0 && (
            <ul className="p-6 space-y-3">
              {result.indicators.map((ind, i) => (
                <li key={i} className="flex gap-3">
                  <span className="shrink-0 chip border-amber-400/40 text-amber-300 h-fit">{ind.category} +{ind.weight}</span>
                  <div>
                    <p className="text-sm text-slate-200 font-mono break-all">"{ind.phrase}"</p>
                    <p className="text-sm text-slate-400">{ind.explanation}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="px-6 pb-6">
            <p className="text-xs text-slate-500">
              This automated analysis flags common fraud tactics. It cannot read intent. Never share OTPs, PINs or
              passwords, whatever a message claims.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BeforeFraud() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as TabId) ?? 'upi';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Before Fraud</h1>
          <p className="mt-1 text-sm text-slate-400">Preventive intelligence: check an identifier before money moves.</p>
        </div>
        <Link to="/graph" className="btn-secondary text-sm shrink-0">
          <ScanQrCode size={14} /> Open Intelligence Graph
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setParams({ tab: t.id })}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              tab === t.id ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'upi' && <UpiChecker />}
      {tab === 'qr' && <QrScanner />}
      {tab === 'phone' && <PhoneChecker />}
      {tab === 'url' && <UrlChecker />}
      {tab === 'message' && <MessageAnalyzer />}
    </div>
  );
}
