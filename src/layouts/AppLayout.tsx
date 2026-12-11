import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  ShieldAlert,
  FileWarning,
  Orbit,
  History,
  Info,
  Settings,
  LifeBuoy,
  LogOut,
  Menu,
  X,
  Bell,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { SceneShell } from '@/components/SceneShell';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/before-fraud', label: 'Before Fraud', icon: ShieldAlert },
  { to: '/after-fraud', label: 'After Fraud', icon: FileWarning },
  { to: '/graph', label: 'Intelligence Graph', icon: Orbit },
  { to: '/incidents', label: 'Incident History', icon: History },
  { to: '/about', label: 'About', icon: Info },
  { to: '/support', label: 'Support', icon: LifeBuoy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const initials = (user?.email ?? 'U').slice(0, 2).toUpperCase();

  return (
    <SceneShell>
      <header className="sticky top-0 z-40 glass-strong border-b border-white/10">
        <div className="section-pad h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button className="lg:hidden p-2 -ml-2 text-slate-300" onClick={() => setMenuOpen((o) => !o)} aria-label="Toggle menu">
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <NavLink to="/dashboard" className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-sky-600 flex items-center justify-center shadow-glow-sm shrink-0">
                <ShieldCheck size={20} className="text-navy-950" />
              </span>
              <span className="font-display font-bold text-white text-lg tracking-tight truncate">
                TRUSTNET <span className="text-cyan-400">AI</span>
              </span>
            </NavLink>
          </div>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.slice(0, 6).map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'text-cyan-300 bg-cyan-500/10' : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button className="p-2 text-slate-400 hover:text-white relative" aria-label="Notifications">
              <Bell size={18} />
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10">
              <span className="w-8 h-8 rounded-full bg-navy-600 border border-cyan-500/40 flex items-center justify-center text-xs font-semibold text-cyan-300">
                {initials}
              </span>
              <span className="text-xs text-slate-400 max-w-[120px] truncate hidden md:block">{user?.email}</span>
            </div>
            <button onClick={signOut} className="btn-ghost !px-2.5" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="lg:hidden border-t border-white/10 px-4 py-3 space-y-1 bg-navy-900/95">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive ? 'text-cyan-300 bg-cyan-500/10' : 'text-slate-300 hover:bg-white/5'
                  }`
                }
              >
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="section-pad py-6 lg:py-8 max-w-7xl mx-auto animate-fade-in">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 mt-8">
        <div className="section-pad py-6 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between gap-3 text-xs text-slate-500">
          <p>TRUSTNET AI - Unified Financial Fraud Prevention and Complaint Assistance Platform</p>
          <p>Independent prototype. Not affiliated with any bank, government agency or police system.</p>
        </div>
      </footer>
    </SceneShell>
  );
}
