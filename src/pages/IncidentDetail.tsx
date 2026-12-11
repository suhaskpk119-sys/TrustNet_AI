import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  FileDown,
  Paperclip,
  Fingerprint,
  History,
  Link2,
  TriangleAlert,
  ScanText,
} from 'lucide-react';
import { getIncident, getIncidentEvidence, getIncidentIdentifiers, getRelatedIncidents, buildTimeline } from '@/lib/incidents';
import { getMatchesForIdentifier } from '@/lib/intelligence';
import { generateComplaintReport } from '@/lib/report';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { EvidenceRow, IncidentMatch, IncidentRow, IdentifierRow } from '@/lib/types';

const SOURCE_LABELS: Record<string, string> = {
  user: 'User-entered',
  evidence: 'Extracted from evidence',
};

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<IncidentRow | null>(null);
  const [evidence, setEvidence] = useState<EvidenceRow[]>([]);
  const [identifiers, setIdentifiers] = useState<{ identifier: IdentifierRow; source: string }[]>([]);
  const [related, setRelated] = useState<IncidentRow[]>([]);
  const [matches, setMatches] = useState<IncidentMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const inc = await getIncident(id);
        if (!inc) {
          setNotFound(true);
          return;
        }
        setIncident(inc);
        const [ev, ids, rel] = await Promise.all([
          getIncidentEvidence(id),
          getIncidentIdentifiers(id),
          getRelatedIncidents(id),
        ]);
        setEvidence(ev);
        setIdentifiers(ids);
        setRelated(rel);
        const allMatches: IncidentMatch[] = [];
        for (const { identifier } of ids) {
          const m = await getMatchesForIdentifier(identifier.id);
          allMatches.push(...m.filter((x) => x.id !== id));
        }
        setMatches(allMatches);
      } catch (err) {
        toast('error', err instanceof Error ? `Could not load incident: ${err.message}` : 'Could not load incident.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const timeline = useMemo(
    () => (incident ? buildTimeline(incident, evidence) : []),
    [incident, evidence],
  );

  const downloadReport = () => {
    if (!incident) return;
    const doc = generateComplaintReport({ incident, evidence, identifiers, relatedIncidents: related, matches });
    doc.save(`TRUSTNET-AI-Complaint-Report-${incident.id.slice(0, 8)}.pdf`);
    toast('success', 'Complaint assistance report downloaded. Review it before submitting anything officially.');
  };

  const missingEvidence = useMemo(() => {
    if (!incident) return [];
    const missing: string[] = [];
    if (!incident.reference_number) missing.push('Transaction reference number was not provided.');
    if (!incident.bank_provider) missing.push('Bank / payment provider name was not provided.');
    if (evidence.length === 0) missing.push('No evidence files were uploaded.');
    for (const ev of evidence) {
      if (ev.status !== 'processed') missing.push(`Evidence "${ev.filename}" finished with status: ${ev.status}.`);
    }
    return missing;
  }, [incident, evidence]);

  if (loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center">
        <Loader2 size={26} className="text-cyan-400 animate-spin" />
      </div>
    );
  }

  if (notFound || !incident) {
    return (
      <div className="card p-10 text-center">
        <TriangleAlert size={30} className="mx-auto text-amber-400 mb-3" />
        <h1 className="font-display font-semibold text-white">Incident not found</h1>
        <p className="mt-2 text-sm text-slate-400">It may have been deleted.</p>
        <Link to="/incidents" className="btn-secondary mt-5">Back to Incident History</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/incidents" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-cyan-300">
        <ArrowLeft size={15} /> Incident History
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{incident.title}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {incident.category} - Registered {new Date(incident.created_at).toLocaleString()}
          </p>
        </div>
        <button onClick={downloadReport} className="btn-primary shrink-0">
          <FileDown size={16} /> Download Complaint Report (PDF)
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          <section className="card p-6">
            <h2 className="font-display font-semibold text-white mb-4">Incident overview</h2>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{incident.description}</p>
            {incident.additional_details && (
              <div className="mt-4 rounded-lg border border-white/10 bg-navy-900/60 p-4">
                <p className="text-xs uppercase tracking-wider text-slate-500 mb-1.5">Additional details</p>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{incident.additional_details}</p>
              </div>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-display font-semibold text-white mb-4">Transaction details</h2>
            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {[
                ['Incident date', incident.incident_date],
                ['Approx. time', incident.incident_time],
                ['Transaction date', incident.transaction_date],
                ['Amount', incident.amount != null ? `INR ${incident.amount}` : null],
                ['Payment method', incident.payment_method],
                ['Bank / provider', incident.bank_provider],
                ['Reference number', incident.reference_number],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <dt className="text-xs uppercase tracking-wider text-slate-500">{label}</dt>
                  <dd className="mt-0.5 text-slate-200">{value || '-'}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Fingerprint size={17} className="text-cyan-400" />
              <h2 className="font-display font-semibold text-white">Extracted & entered identifiers</h2>
            </div>
            {identifiers.length === 0 ? (
              <p className="text-sm text-slate-500">No identifiers were recorded for this incident.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {identifiers.map(({ identifier, source }) => (
                  <span
                    key={identifier.id}
                    className="chip border-cyan-500/30 bg-cyan-500/5 font-mono text-[11px] text-cyan-200"
                    title={`${SOURCE_LABELS[source] ?? source} - ${identifier.verification_status.replace('_', ' ')}`}
                  >
                    {identifier.type.toUpperCase()}: {identifier.display}
                    <span className="text-slate-500 font-sans">({SOURCE_LABELS[source] ?? source})</span>
                  </span>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500">
              Extracted information comes from automated pattern recognition and is not verified. Check each identifier
              in the Before Fraud module for its historical status.
            </p>
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Paperclip size={17} className="text-accent-violet" />
              <h2 className="font-display font-semibold text-white">Evidence index ({evidence.length})</h2>
            </div>
            {evidence.length === 0 ? (
              <p className="text-sm text-slate-500">No evidence files were uploaded for this incident.</p>
            ) : (
              <ul className="space-y-3">
                {evidence.map((ev) => (
                  <li key={ev.id} className="rounded-lg border border-white/10 bg-navy-900/60 p-4">
                    <div className="flex items-center gap-3">
                      <ScanText size={16} className={ev.status === 'processed' ? 'text-emerald-400' : 'text-red-400'} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-slate-200 truncate">{ev.filename}</p>
                        <p className="text-xs text-slate-500">
                          {ev.file_type.toUpperCase()} - {(ev.file_size / 1024).toFixed(0)} KB -{' '}
                          {ev.status === 'processed' ? 'Processed' : 'Failed'} - {new Date(ev.created_at).toLocaleString()}
                        </p>
                      </div>
                      {ev.extracted_data && (
                        <Link to={`/incidents/${incident.id}`} className="text-xs text-cyan-300 shrink-0" onClick={(e) => e.preventDefault()}>
                          {Object.values(ev.extracted_data).flat().length} item(s) extracted
                        </Link>
                      )}
                    </div>
                    {ev.error && <p className="mt-2 text-xs text-amber-300">{ev.error}</p>}
                    {ev.extracted_data && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {Object.entries(ev.extracted_data).flatMap(([kind, values]) =>
                          (values as string[]).map((v) => (
                            <span key={`${kind}-${v}`} className="chip border-white/10 bg-white/5 text-slate-300 font-mono text-[10px]">
                              {kind.replace('_', ' ')}: {v}
                            </span>
                          )),
                        )}
                      </div>
                    )}
                    {ev.extracted_text && (
                      <details className="mt-2">
                        <summary className="text-xs text-cyan-300 cursor-pointer">View extracted text</summary>
                        <pre className="mt-2 max-h-40 overflow-y-auto rounded bg-navy-950/80 p-3 text-[11px] font-mono text-slate-400 whitespace-pre-wrap">
                          {ev.extracted_text}
                        </pre>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <History size={17} className="text-cyan-400" />
              <h2 className="font-display font-semibold text-white">Incident timeline</h2>
            </div>
            {timeline.length === 0 ? (
              <p className="text-sm text-slate-500">No timestamped events are available. Timestamps are never invented.</p>
            ) : (
              <ol className="relative border-l border-white/10 ml-3 space-y-5">
                {timeline.map((ev, i) => (
                  <li key={i} className="pl-6">
                    <span className="absolute -left-[5px] w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-glow-sm" style={{ top: '0.3rem' }} />
                    <p className="text-sm text-slate-200">{ev.label}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(ev.at).toLocaleString()} - {ev.source}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Link2 size={17} className="text-accent-violet" />
              <h2 className="font-display font-semibold text-white">Related incidents</h2>
            </div>
            {related.length === 0 ? (
              <p className="text-sm text-slate-500">No other incidents share identifiers with this one yet.</p>
            ) : (
              <ul className="space-y-2">
                {related.map((rel) => (
                  <li key={rel.id}>
                    <Link to={`/incidents/${rel.id}`} className="block rounded-lg border border-white/10 bg-navy-900/60 p-3 hover:border-cyan-500/40 transition-colors">
                      <p className="text-sm text-slate-200">{rel.title}</p>
                      <p className="text-xs text-slate-500">{rel.category} - {new Date(rel.created_at).toLocaleDateString()}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-slate-500">
              Shared identifiers only indicate a match in available records. They do not establish identity,
              coordination or guilt.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="font-display font-semibold text-white mb-4">Historical matches ({matches.length})</h2>
            {matches.length === 0 ? (
              <p className="text-sm text-slate-500">No other registered incidents matched this incident's identifiers.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {matches.map((m, i) => (
                  <li key={`${m.id}-${i}`} className="rounded-lg border border-white/10 bg-navy-900/60 p-3">
                    <p className="text-slate-200">{m.title}</p>
                    <p className="text-xs text-slate-500">
                      {m.category} - via {m.link_source.replace('_', ' ')} identifier
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-display font-semibold text-white mb-4">Missing or pending evidence</h2>
            {missingEvidence.length === 0 ? (
              <p className="text-sm text-emerald-300">No missing evidence items were detected.</p>
            ) : (
              <ul className="space-y-1.5">
                {missingEvidence.map((m, i) => (
                  <li key={i} className="text-sm text-amber-300/90 flex gap-2">
                    <span>-</span> {m}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="card p-6">
            <Link to="/graph" className="btn-secondary w-full">View in Intelligence Graph</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
