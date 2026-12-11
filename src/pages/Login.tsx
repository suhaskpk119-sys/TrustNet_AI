import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Loader2, UserPlus, LogIn, Network } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { PageScene } from '@/components/scenes/PageScene';

export default function Login() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'register'>(params.get('mode') === 'register' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast('warning', 'Please enter your email and a password.');
      return;
    }
    if (password.length < 8) {
      toast('warning', 'Password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'register') {
        const { error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        toast('success', 'Account created. Welcome to TRUSTNET AI.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      navigate('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      toast('error', message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 flex flex-col relative">
      <PageScene kind="gateway" />
      <div className="flex-1 flex items-center justify-center section-pad py-12 relative z-10">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
            <span className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-sky-600 flex items-center justify-center shadow-glow-sm">
              <ShieldCheck size={22} className="text-navy-950" />
            </span>
            <span className="font-display font-bold text-white text-xl tracking-tight">
              TRUSTNET <span className="text-cyan-400">AI</span>
            </span>
          </Link>

          <div className="card p-8">
            <h1 className="font-display text-2xl font-bold text-white text-center">
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h1>
            <p className="mt-2 text-sm text-slate-400 text-center">
              {mode === 'login'
                ? 'Access your fraud intelligence workspace.'
                : 'Start checking identifiers and registering incidents.'}
            </p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label className="label" htmlFor="email">Email address</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    className="input pl-10"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="input pl-10"
                    placeholder={mode === 'login' ? 'Your password' : 'At least 8 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full !py-3">
                {busy ? <Loader2 size={16} className="animate-spin" /> : mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-400">
              {mode === 'login' ? (
                <>
                  New to TRUSTNET AI?{' '}
                  <button onClick={() => setMode('register')} className="text-cyan-300 font-medium hover:underline">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button onClick={() => setMode('login')} className="text-cyan-300 font-medium hover:underline">
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>

          <div className="mt-6 flex items-start gap-3 text-xs text-slate-500">
            <Network size={16} className="shrink-0 text-slate-600 mt-0.5" />
            <p>
              TRUSTNET AI is an independent prototype for fraud-intelligence demonstrations. Your account stores only
              your email. Never enter real passwords you use elsewhere.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
