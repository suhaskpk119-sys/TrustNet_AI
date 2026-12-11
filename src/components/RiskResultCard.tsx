import { ShieldCheck, ShieldAlert, ShieldQuestion, TriangleAlert } from 'lucide-react';
import type { RiskResult } from '@/lib/types';
import { riskColorFor } from '@/lib/riskEngine';

const BAND_ICON = {
  LOW: ShieldCheck,
  MODERATE: ShieldQuestion,
  HIGH: TriangleAlert,
  'VERY HIGH': ShieldAlert,
} as const;

export function RiskResultCard({ result }: { result: RiskResult }) {
  const color = riskColorFor(result.category);
  const Icon = BAND_ICON[result.category];

  return (
    <div className="card overflow-hidden animate-fade-in">
      <div className="p-6 border-b border-white/10" style={{ background: `linear-gradient(135deg, ${color}14, transparent 60%)` }}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div
            className="shrink-0 w-24 h-24 rounded-2xl flex flex-col items-center justify-center border"
            style={{ borderColor: `${color}55`, background: `${color}12`, boxShadow: `0 0 30px ${color}22` }}
          >
            <span className="text-3xl font-display font-bold" style={{ color }}>
              {result.score}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">/ 100</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-lg font-display font-semibold text-white">{result.category} RISK</span>
              <span className="chip" style={{ borderColor: `${color}55`, color, background: `${color}11` }}>
                <Icon size={12} /> {result.inputType.toUpperCase()} assessment
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400 break-all">
              Checked: <span className="font-mono text-slate-200">{result.input}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Historical status: <span className="text-slate-300">{result.verificationStatus.replace('_', ' ')}</span>
            </p>
            <div className="mt-3 h-2 rounded-full bg-navy-600 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.max(3, result.score)}%`, background: color, boxShadow: `0 0 12px ${color}` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <section>
          <h4 className="text-sm font-semibold text-white mb-3">Why this result (explainable factors)</h4>
          <ul className="space-y-2">
            {result.reasons.map((r, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span
                  className="shrink-0 mt-1.5 w-2 h-2 rounded-full"
                  style={{ background: r.weight > 0 ? color : '#475569' }}
                />
                <div>
                  <span className="text-slate-200 font-medium">{r.label}</span>
                  {r.weight > 0 && <span className="ml-2 text-xs text-slate-500">+{r.weight} pts</span>}
                  <p className="text-slate-400">{r.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {result.matches.length > 0 && (
          <section>
            <h4 className="text-sm font-semibold text-white mb-3">
              Matching historical incidents ({result.matches.length})
            </h4>
            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-navy-900/80 text-left text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-2.5 font-medium">Incident</th>
                    <th className="px-4 py-2.5 font-medium">Category</th>
                    <th className="px-4 py-2.5 font-medium hidden sm:table-cell">Amount</th>
                    <th className="px-4 py-2.5 font-medium hidden md:table-cell">Reported</th>
                    <th className="px-4 py-2.5 font-medium hidden lg:table-cell">Link source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {result.matches.map((m) => (
                    <tr key={m.id} className="text-slate-300">
                      <td className="px-4 py-2.5">{m.title}</td>
                      <td className="px-4 py-2.5">{m.category}</td>
                      <td className="px-4 py-2.5 hidden sm:table-cell">{m.amount != null ? `INR ${m.amount}` : '-'}</td>
                      <td className="px-4 py-2.5 hidden md:table-cell">{new Date(m.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-2.5 hidden lg:table-cell text-slate-500">{m.link_source.replace('_', ' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-white mb-2">Recommendations</h4>
            <ul className="space-y-1.5">
              {result.recommendations.map((r, i) => (
                <li key={i} className="text-sm text-slate-400 flex gap-2">
                  <span className="text-cyan-400 shrink-0">-</span> {r}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-2">Limitations</h4>
            <ul className="space-y-1.5">
              {result.limitations.map((l, i) => (
                <li key={i} className="text-sm text-slate-500 flex gap-2">
                  <span className="shrink-0">-</span> {l}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
