import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, Loader2, Trash2, FileWarning } from 'lucide-react';
import { listIncidents, deleteIncident } from '@/lib/incidents';
import { audit } from '@/lib/intelligence';
import { useToast } from '@/components/Toast';
import type { IncidentRow } from '@/lib/types';

export default function IncidentHistory() {
  const [incidents, setIncidents] = useState<IncidentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      setIncidents(await listIncidents());
    } catch (err) {
      toast('error', err instanceof Error ? `Could not load incidents: ${err.message}` : 'Could not load incidents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(incidents.map((i) => i.category))),
    [incidents],
  );

  const filtered = useMemo(
    () =>
      incidents.filter((i) => {
        if (category !== 'all' && i.category !== category) return false;
        if (!query) return true;
        const q = query.toLowerCase();
        return (
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.suspected_upi ?? '').toLowerCase().includes(q) ||
          (i.suspected_phone ?? '').toLowerCase().includes(q) ||
          (i.suspected_url ?? '').toLowerCase().includes(q)
        );
      }),
    [incidents, query, category],
  );

  const handleDelete = async (inc: IncidentRow) => {
    if (!window.confirm(`Delete incident "${inc.title}" and its associated evidence? This cannot be undone.`)) return;
    try {
      await deleteIncident(inc);
      await audit('incident_deleted', 'incident', inc.id);
      toast('success', 'Incident and associated evidence deleted.');
      setIncidents((prev) => prev.filter((i) => i.id !== inc.id));
    } catch (err) {
      toast('error', err instanceof Error ? `Could not delete: ${err.message}` : 'Could not delete the incident.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center">
        <Loader2 size={26} className="text-cyan-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Incident History</h1>
        <p className="mt-1 text-sm text-slate-400">All incidents registered in the shared intelligence database.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            className="input pl-10"
            placeholder="Search by title, description or identifier..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select className="input sm:w-56" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <FileWarning size={32} className="mx-auto text-slate-600 mb-3" />
          <h2 className="font-display font-semibold text-white">
            {incidents.length === 0 ? 'No incidents registered yet' : 'No incidents match your search'}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {incidents.length === 0
              ? 'Register your first incident from the After Fraud module to start building intelligence.'
              : 'Try a different search term or category filter.'}
          </p>
          {incidents.length === 0 && (
            <Link to="/after-fraud" className="btn-primary mt-5">Register Incident</Link>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="bg-navy-900/80 text-left text-xs uppercase tracking-wider text-slate-400 border-b border-white/10">
                  <th className="px-5 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Incident date</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((inc) => (
                  <tr key={inc.id} className="hover:bg-white/[0.03]">
                    <td className="px-5 py-3">
                      <Link to={`/incidents/${inc.id}`} className="text-slate-100 hover:text-cyan-300 font-medium">
                        {inc.title}
                      </Link>
                      <p className="text-xs text-slate-500 max-w-sm truncate">{inc.description}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{inc.category}</td>
                    <td className="px-4 py-3 text-slate-300">{inc.amount != null ? `INR ${inc.amount}` : '-'}</td>
                    <td className="px-4 py-3 text-slate-400">{inc.incident_date ?? '-'}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(inc.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(inc)}
                        className="p-2 text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-500/10"
                        title="Delete incident"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 flex items-center gap-1.5">
        <History size={12} /> Deleting an incident also removes its evidence files from storage. This action cannot be undone.
      </p>
    </div>
  );
}
