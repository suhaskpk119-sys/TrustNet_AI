import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileWarning,
  Upload,
  Loader2,
  Trash2,
  CheckCircle2,
  XCircle,
  ScanText,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { createIncident } from '@/lib/incidents';
import { processEvidenceFile, validateFile, ALLOWED_EXTENSIONS } from '@/lib/evidence';
import { linkIdentifierToIncident, extractAndLinkEvidence, audit, refreshRelationshipsForIncident } from '@/lib/intelligence';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { ExtractedData } from '@/lib/types';

interface StagedFile {
  file: File;
  result: Awaited<ReturnType<typeof processEvidenceFile>>;
}

const CATEGORIES = [
  'UPI fraud',
  'Phishing / fake website',
  'Fake customer care',
  'Investment scam',
  'Job / task scam',
  'Loan app harassment',
  'Online purchase fraud',
  'Impersonation',
  'Other',
];

export default function AfterFraud() {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    incident_date: '',
    incident_time: '',
    transaction_date: '',
    amount: '',
    payment_method: '',
    bank_provider: '',
    reference_number: '',
    suspected_phone: '',
    suspected_upi: '',
    suspected_url: '',
    additional_details: '',
  });
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [processing, setProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const addFiles = useCallback(
    async (files: FileList | null) => {
      if (!files) return;
      for (const file of Array.from(files)) {
        const preValidation = validateFile(file);
        if (preValidation) {
          toast('error', preValidation);
          continue;
        }
        setProcessing(true);
        try {
          const result = await processEvidenceFile(file);
          if (result.status === 'failed') {
            toast('error', result.error ?? `"${file.name}" could not be processed.`);
          } else if (result.error) {
            toast('warning', `"${file.name}": ${result.error}`);
          } else {
            toast('success', `"${file.name}" processed and text extracted.`);
          }
          setStaged((prev) => [...prev, { file, result }]);
        } catch (err) {
          toast('error', err instanceof Error ? `Processing "${file.name}" failed: ${err.message}` : `Processing "${file.name}" failed.`);
        } finally {
          setProcessing(false);
        }
      }
    },
    [toast],
  );

  const removeStaged = (index: number) => setStaged((prev) => prev.filter((_, i) => i !== index));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast('warning', 'Please provide at least a title and description.');
      return;
    }
    setSubmitting(true);
    try {
      const incident = await createIncident({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        incident_date: form.incident_date || null,
        incident_time: form.incident_time || null,
        transaction_date: form.transaction_date || null,
        amount: form.amount || null,
        payment_method: form.payment_method || null,
        bank_provider: form.bank_provider || null,
        reference_number: form.reference_number || null,
        suspected_phone: form.suspected_phone || null,
        suspected_upi: form.suspected_upi || null,
        suspected_url: form.suspected_url || null,
        additional_details: form.additional_details || null,
      });

      // Link user-entered identifiers
      if (form.suspected_upi) await linkIdentifierToIncident(incident.id, 'upi', form.suspected_upi, 'user');
      if (form.suspected_phone) await linkIdentifierToIncident(incident.id, 'phone', form.suspected_phone, 'user');
      if (form.suspected_url) await linkIdentifierToIncident(incident.id, 'url', form.suspected_url, 'user');

      // Upload evidence files to private storage and record rows
      for (const { file, result } of staged) {
        const path = `${incident.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from('evidence').upload(path, file, { upsert: false });
        if (uploadError) throw uploadError;
        const { error: insertError } = await supabase.from('evidence').insert({
          incident_id: incident.id,
          filename: file.name,
          file_type: file.name.split('.').pop()?.toLowerCase() ?? 'bin',
          file_size: file.size,
          storage_path: path,
          status: result.status,
          extracted_text: result.extractedText,
          extracted_data: result.extractedData,
          error: result.error,
        });
        if (insertError) throw insertError;
        if (result.extractedData) {
          await extractAndLinkEvidence(incident.id, result.extractedData, 'evidence');
        }
      }
      await refreshRelationshipsForIncident(incident.id);
      await audit('incident_created', 'incident', incident.id, { evidence: staged.length });

      toast('success', 'Incident registered. Opening the incident analysis page...');
      navigate(`/incidents/${incident.id}`);
    } catch (err) {
      toast('error', err instanceof Error ? `Could not register the incident: ${err.message}` : 'Could not register the incident.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Register an Incident</h1>
        <p className="mt-1 text-sm text-slate-400">
          Record what happened, attach evidence, and let TRUSTNET AI organise the details for your complaint.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <section className="card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <FileWarning size={18} className="text-accent-violet" />
            <h2 className="font-display font-semibold text-white">What happened</h2>
          </div>
          <div>
            <label className="label" htmlFor="title">Incident title *</label>
            <input id="title" className="input" placeholder="e.g. Fake customer support UPI request" value={form.title} onChange={set('title')} required />
          </div>
          <div>
            <label className="label" htmlFor="description">Description *</label>
            <textarea id="description" rows={4} className="input" placeholder="Describe the sequence of events in your own words." value={form.description} onChange={set('description')} required />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="category">Category</label>
              <select id="category" className="input" value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="amount">Amount lost (INR)</label>
              <input id="amount" type="number" min="0" step="0.01" className="input" placeholder="e.g. 15000" value={form.amount} onChange={set('amount')} />
            </div>
          </div>
        </section>

        <section className="card p-6 space-y-5">
          <h2 className="font-display font-semibold text-white">When</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label" htmlFor="incident-date">Incident date</label>
              <input id="incident-date" type="date" className="input" value={form.incident_date} onChange={set('incident_date')} />
            </div>
            <div>
              <label className="label" htmlFor="incident-time">Approx. time</label>
              <input id="incident-time" type="time" className="input" value={form.incident_time} onChange={set('incident_time')} />
            </div>
            <div>
              <label className="label" htmlFor="tx-date">Transaction date</label>
              <input id="tx-date" type="date" className="input" value={form.transaction_date} onChange={set('transaction_date')} />
            </div>
          </div>
        </section>

        <section className="card p-6 space-y-5">
          <h2 className="font-display font-semibold text-white">Transaction details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="payment-method">Payment method</label>
              <input id="payment-method" className="input" placeholder="e.g. UPI, NEFT, card" value={form.payment_method} onChange={set('payment_method')} />
            </div>
            <div>
              <label className="label" htmlFor="bank">Bank / payment provider (optional)</label>
              <input id="bank" className="input" placeholder="e.g. XYZ Bank" value={form.bank_provider} onChange={set('bank_provider')} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="ref">Transaction reference number</label>
              <input id="ref" className="input font-mono" placeholder="UTR / RRN / reference" value={form.reference_number} onChange={set('reference_number')} />
            </div>
          </div>
        </section>

        <section className="card p-6 space-y-5">
          <h2 className="font-display font-semibold text-white">Suspected identifiers</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label" htmlFor="suspect-phone">Phone number</label>
              <input id="suspect-phone" className="input font-mono" placeholder="+91 98XXX XXXXX" value={form.suspected_phone} onChange={set('suspected_phone')} />
            </div>
            <div>
              <label className="label" htmlFor="suspect-upi">UPI ID</label>
              <input id="suspect-upi" className="input font-mono" placeholder="name@bank" value={form.suspected_upi} onChange={set('suspected_upi')} />
            </div>
            <div>
              <label className="label" htmlFor="suspect-url">Website URL</label>
              <input id="suspect-url" className="input font-mono" placeholder="https://..." value={form.suspected_url} onChange={set('suspected_url')} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="extras">Additional details</label>
            <textarea id="extras" rows={2} className="input" placeholder="Anything else that may help (chat handles, app names...)" value={form.additional_details} onChange={set('additional_details')} />
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/5 p-3">
            <ShieldAlert size={15} className="text-amber-300 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-200/80">
              Never enter passwords, OTPs, UPI PINs, CVVs or banking login credentials. TRUSTNET AI will never ask for them.
            </p>
          </div>
        </section>

        <section className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-white">Evidence (optional)</h2>
            {processing && <Loader2 size={16} className="animate-spin text-cyan-400" />}
          </div>
          <label
            htmlFor="evidence-upload"
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/15 hover:border-violet-500/50 bg-navy-900/50 px-6 py-8 text-center cursor-pointer transition-colors"
          >
            <Upload size={24} className="text-slate-500" />
            <span className="text-sm text-slate-300">Upload screenshots, documents, text or CSV files</span>
            <span className="text-xs text-slate-500">
              Allowed: {ALLOWED_EXTENSIONS.join(', ').toUpperCase()} - up to 10 MB each - processed for OCR locally
            </span>
          </label>
          <input
            id="evidence-upload"
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.pdf,.txt,.csv"
            className="sr-only"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {staged.length > 0 && (
            <ul className="space-y-2">
              {staged.map(({ file, result }, i) => (
                <li key={`${file.name}-${i}`} className="rounded-lg border border-white/10 bg-navy-900/60 p-3.5">
                  <div className="flex items-center gap-3">
                    {result.status === 'processed' ? (
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle size={16} className="text-red-400 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-200 truncate">{file.name}</p>
                      <p className="text-xs text-slate-500">
                        {file.name.split('.').pop()?.toUpperCase()} - {(file.size / 1024).toFixed(0)} KB - {result.status}
                        {result.error ? ` - ${result.error}` : ''}
                      </p>
                    </div>
                    <button type="button" onClick={() => removeStaged(i)} className="btn-ghost !p-2" aria-label={`Remove ${file.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {result.extractedData && <ExtractedSummary data={result.extractedData} />}
                  {result.extractedText && (
                    <details className="mt-2">
                      <summary className="text-xs text-cyan-300 cursor-pointer flex items-center gap-1.5">
                        <ScanText size={12} /> View extracted text
                      </summary>
                      <pre className="mt-2 max-h-40 overflow-y-auto rounded bg-navy-950/80 p-3 text-[11px] font-mono text-slate-400 whitespace-pre-wrap">{result.extractedText}</pre>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <button type="submit" disabled={submitting || processing} className="btn-primary w-full !py-3 text-base">
          {submitting ? <Loader2 size={17} className="animate-spin" /> : <Send size={16} />}
          {submitting ? 'Registering incident...' : 'Register Incident'}
        </button>
      </form>
    </div>
  );
}

function ExtractedSummary({ data }: { data: ExtractedData }) {
  const entries: [string, string[]][] = [
    ['UPI IDs', data.upi_ids],
    ['Phones', data.phones],
    ['URLs', data.urls],
    ['Emails', data.emails],
    ['References', data.references],
    ['Dates', data.dates],
    ['Amounts', data.amounts],
  ];
  const active = entries.filter(([, v]) => v.length > 0);
  if (active.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/5 pt-3">
      <span className="text-xs text-slate-500 w-full mb-1">Extracted (not verified) information:</span>
      {active.map(([label, values]) =>
        values.map((v) => (
          <span key={`${label}-${v}`} className="chip border-cyan-500/30 bg-cyan-500/5 text-cyan-200 font-mono text-[11px]">
            {label}: {v}
          </span>
        )),
      )}
    </div>
  );
}
