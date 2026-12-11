import { useEffect, useState } from 'react';
import { LogOut, Shield, Info, Loader2, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
interface PreferenceState {
  reducedMotion: boolean;
  showExtractionWarnings: boolean;
}

const PREF_KEY = 'trustnet_preferences';

export default function Settings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [prefs, setPrefs] = useState<PreferenceState>({ reducedMotion: false, showExtractionWarnings: true });
  const [saving, setSaving] = useState(false);
  const [auditRows, setAuditRows] = useState<{ id: string; action: string; entity: string | null; created_at: string }[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(PREF_KEY);
    if (stored) {
      try {
        setPrefs({ ...prefs, ...JSON.parse(stored) });
      } catch {
        /* ignore malformed local prefs */
      }
    }
    (async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('id, action, entity, created_at')
        .order('created_at', { ascending: false })
        .limit(10);
      setAuditRows((data ?? []) as typeof auditRows);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<PreferenceState>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    localStorage.setItem(PREF_KEY, JSON.stringify(next));
  };

  const saveProfilePrefs = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('audit_logs')
        .insert({ action: 'settings_updated', entity: 'user_preferences', details: { prefs } });
      if (error) throw error;
      toast('success', 'Preferences saved.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">Your account, display preferences and recent account activity.</p>
      </div>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-4">Account</h2>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm text-slate-200">{user?.email}</p>
            <p className="text-xs text-slate-500">Signed in - email/password authentication</p>
          </div>
          <button onClick={signOut} className="btn-danger">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </section>

      <section className="card p-6 space-y-5">
        <h2 className="font-display font-semibold text-white">Display & accessibility</h2>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span>
            <span className="text-sm text-slate-200 block">Reduce motion</span>
            <span className="text-xs text-slate-500">Disables auto-rotating 3D scenes and tilt effects (also honoured from your system setting).</span>
          </span>
          <input
            type="checkbox"
            checked={prefs.reducedMotion}
            onChange={(e) => update({ reducedMotion: e.target.checked })}
            className="w-4 h-4 accent-cyan-400"
          />
        </label>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span>
            <span className="text-sm text-slate-200 block">Extraction warnings</span>
            <span className="text-xs text-slate-500">Remind you that OCR results are not verified information.</span>
          </span>
          <input
            type="checkbox"
            checked={prefs.showExtractionWarnings}
            onChange={(e) => update({ showExtractionWarnings: e.target.checked })}
            className="w-4 h-4 accent-cyan-400"
          />
        </label>
        <button onClick={saveProfilePrefs} disabled={saving} className="btn-primary">
          {saving ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
      </section>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-1">Recent account activity</h2>
        <p className="text-xs text-slate-500 mb-4">Security-relevant actions recorded in the audit log.</p>
        {auditRows.length === 0 ? (
          <p className="text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-2">
            {auditRows.map((row) => (
              <li key={row.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-2">
                <span className="text-slate-300 flex items-center gap-2">
                  <Shield size={13} className="text-cyan-400" /> {row.action.replace(/_/g, ' ')}
                  {row.entity && <span className="text-slate-500">({row.entity})</span>}
                </span>
                <span className="text-xs text-slate-500">{new Date(row.created_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-6">
        <h2 className="font-display font-semibold text-white mb-3 flex items-center gap-2">
          <Info size={16} className="text-slate-400" /> Security notes for this prototype
        </h2>
        <ul className="space-y-2 text-sm text-slate-400">
          <li>- Sessions are handled by Supabase Auth with hashed passwords and secure tokens.</li>
          <li>- Evidence files are stored in a private bucket; access requires a signed-in session.</li>
          <li>- Uploaded files are validated by extension, size and content signature, and are never executed.</li>
          <li>- All database access is parameterised through row-level-security-protected APIs.</li>
          <li>- Before a production deployment, add rate limiting, MFA, retention policies and infrastructure hardening.</li>
        </ul>
      </section>
    </div>
  );
}
