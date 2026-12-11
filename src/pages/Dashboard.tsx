import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileWarning,
  Fingerprint,
  Network,
  Paperclip,
  ShieldAlert,
  ScanQrCode,
  MessageSquareWarning,
  ArrowUpRight,
  History,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { TiltCard } from '@/components/TiltCard';
import { riskColorFor } from '@/lib/riskEngine';
import type { RiskCategory } from '@/lib/types';
import type { IncidentRow } from '@/lib/types';

interface Stats {
  totalIncidents: number;
  totalIdentifiers: number;
  totalMatches: number;
  totalEvidence: number;
  highRisk: number;
}

interface RecentMatch {
  id: string;
  checked_value: string;
  checked_type: string;
  matching_incident_count: number;
  risk_score: number;
  risk_category: string;
  created_at: string;
}

const RISK_COLORS = { LOW: '#34d399', MODERATE: '#fbbf24', HIGH: '#fb923c', 'VERY HIGH': '#f87171' };

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentIncidents, setRecentIncidents] = useState<IncidentRow[]>([]);
  const [recentMatches, setRecentMatches] = useState<RecentMatch[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<{ name: string; count: number }[]>([]);
  const [activity, setActivity] = useState<{ day: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    (async () => {
      try {
        const [incidentsRes, identifiersRes, matchesRes, evidenceRes, highRiskRes, allMatchesRes] = await Promise.all([
          supabase.from('incidents').select('*').order('created_at', { ascending: false }).limit(6),
          supabase.from('identifiers').select('id', { count: 'exact', head: true }),
          supabase.from('historical_matches').select('id', { count: 'exact', head: true }),
          supabase.from('evidence').select('id', { count: 'exact', head: true }),
          supabase.from('historical_matches').select('risk_score').gte('risk_score', 60),
          supabase.from('historical_matches').select('*').order('created_at', { ascending: false }).limit(6),
        ]);

        const allIncidentsRes = await supabase.from('incidents').select('category, created_at');
        const incidentsAll = (allIncidentsRes.data ?? []) as IncidentRow[];

        const catCounts = new Map<string, number>();
        for (const inc of incidentsAll) catCounts.set(inc.category, (catCounts.get(inc.category) ?? 0) + 1);
        setCategoryBreakdown(Array.from(catCounts.entries()).map(([name, count]) => ({ name, count })));

        const dayCounts = new Map<string, number>();
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          dayCounts.set(d.toISOString().slice(0, 10), 0);
        }
        for (const inc of incidentsAll) {
          const key = inc.created_at.slice(0, 10);
          if (dayCounts.has(key)) dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
        }
        setActivity(Array.from(dayCounts.entries()).map(([day, count]) => ({
          day: new Date(day).toLocaleDateString(undefined, { weekday: 'short' }),
          count,
        })));

        if (incidentsRes.error) throw incidentsRes.error;
        setRecentIncidents((incidentsRes.data ?? []) as IncidentRow[]);
        setRecentMatches((allMatchesRes.data ?? []) as RecentMatch[]);
        setStats({
          totalIncidents: incidentsAll.length,
          totalIdentifiers: identifiersRes.count ?? 0,
          totalMatches: matchesRes.count ?? 0,
          totalEvidence: evidenceRes.count ?? 0,
          highRisk: (highRiskRes.data ?? []).length,
        });
      } catch (err) {
        toast('error', err instanceof Error ? `Could not load dashboard: ${err.message}` : 'Could not load dashboard.');
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 size={28} className="text-cyan-400 animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: 'Registered incidents', value: stats!.totalIncidents, icon: FileWarning, color: '#38bdf8' },
    { label: 'Unique identifiers', value: stats!.totalIdentifiers, icon: Fingerprint, color: '#22d3ee' },
    { label: 'Historical matches', value: stats!.totalMatches, icon: Network, color: '#8b7cf6' },
    { label: 'Evidence files', value: stats!.totalEvidence, icon: Paperclip, color: '#34d399' },
    { label: 'High-risk assessments', value: stats!.highRisk, icon: ShieldAlert, color: '#f87171' },
  ];

  const quickActions = [
    { to: '/before-fraud?tab=upi', label: 'Check UPI ID', icon: ScanQrCode },
    { to: '/before-fraud?tab=qr', label: 'Scan QR Code', icon: ScanQrCode },
    { to: '/before-fraud?tab=message', label: 'Analyse Message', icon: MessageSquareWarning },
    { to: '/after-fraud', label: 'Register Incident', icon: FileWarning },
    { to: '/graph', label: 'View Intelligence Graph', icon: Network },
  ];

  const empty = stats!.totalIncidents === 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Command Centre</h1>
        <p className="mt-1 text-sm text-slate-400">Live intelligence from the shared fraud database.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }, i) => (
          <TiltCard key={label} maxTilt={4}>
            <div className="card p-5 h-full" style={{ animation: `slideUp 0.4s ease-out ${i * 60}ms both` }}>
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${color}18`, border: `1px solid ${color}40` }}>
                  <Icon size={17} style={{ color }} />
                </span>
                <Link to="/incidents" className="text-slate-600 hover:text-cyan-300" aria-label={`Open ${label}`}>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-white">{value}</p>
              <p className="mt-1 text-xs text-slate-400">{label}</p>
            </div>
          </TiltCard>
        ))}
      </div>

      {/* Quick actions */}
      <section>
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Quick actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {quickActions.map(({ to, label, icon: Icon }) => (
            <Link
              key={label}
              to={to}
              className="card p-4 flex items-center gap-3 hover:border-cyan-500/40 hover:bg-cyan-500/5 transition-all group"
            >
              <Icon size={18} className="text-cyan-400 shrink-0" />
              <span className="text-sm font-medium text-slate-200 group-hover:text-white">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {empty && (
        <div className="card p-8 text-center">
          <Network size={32} className="mx-auto text-slate-600 mb-3" />
          <h2 className="font-display font-semibold text-white">No incidents registered yet</h2>
          <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
            The intelligence database is empty. Register your first incident in the After Fraud module, then the
            dashboard, graph and checks will come alive.
          </p>
          <Link to="/after-fraud" className="btn-primary mt-5">Register Incident</Link>
        </div>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card p-6">
          <h2 className="text-sm font-semibold text-white mb-4">Risk distribution of recent checks</h2>
          {recentMatches.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No preventive checks have been run yet. Results will appear here after you use the Before Fraud module.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={Object.entries(
                    recentMatches.reduce<Record<string, number>>((acc, m) => {
                      acc[m.risk_category] = (acc[m.risk_category] ?? 0) + 1;
                      return acc;
                    }, {}),
                  ).map(([name, value]) => ({ name, value }))}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {recentMatches.map((m, i) => (
                    <Cell key={i} fill={RISK_COLORS[m.risk_category as keyof typeof RISK_COLORS] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#081226', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#e2e8f0' }}
                />
                <Legend formatter={(v) => <span className="text-xs text-slate-400">{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-sm font-semibold text-white mb-4">Incident activity (last 7 days)</h2>
          {stats!.totalIncidents === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No incidents recorded in the last 7 days.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={activity}>
                <XAxis dataKey="day" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#475569" fontSize={11} tickLine={false} axisLine={false} width={24} />
                <Tooltip
                  cursor={{ fill: 'rgba(34,211,238,0.06)' }}
                  contentStyle={{ background: '#081226', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#e2e8f0' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {activity.map((_, i) => (
                    <Cell key={i} fill="#22d3ee" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>
      </div>

      {/* Recent incidents + matches */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Recent incidents</h2>
            <Link to="/incidents" className="text-xs text-cyan-300 hover:underline">View all</Link>
          </div>
          {recentIncidents.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No incidents registered yet.</p>
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-white/10">
                    <th className="px-6 py-2 font-medium">Title</th>
                    <th className="px-4 py-2 font-medium">Category</th>
                    <th className="px-6 py-2 font-medium">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {recentIncidents.map((inc) => (
                    <tr key={inc.id} className="hover:bg-white/[0.03]">
                      <td className="px-6 py-2.5">
                        <Link to={`/incidents/${inc.id}`} className="text-slate-200 hover:text-cyan-300">
                          {inc.title}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">{inc.category}</td>
                      <td className="px-6 py-2.5 text-slate-500">{new Date(inc.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-sm font-semibold text-white mb-4">Recent historical matches</h2>
          {recentMatches.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No preventive checks recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentMatches.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-mono text-slate-200 truncate">{m.checked_value}</p>
                    <p className="text-xs text-slate-500">
                      {m.checked_type.toUpperCase()} - {m.matching_incident_count} matching incident(s)
                    </p>
                  </div>
                  <span className="chip shrink-0" style={{ color: riskColorFor(m.risk_category as RiskCategory), borderColor: `${riskColorFor(m.risk_category as RiskCategory)}55` }}>
                    {m.risk_category} - {m.risk_score}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
