import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate('/login', { replace: true });
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-900 flex flex-col items-center justify-center gap-4">
        <ShieldCheck size={40} className="text-cyan-400 animate-pulse-slow" />
        <Loader2 size={22} className="text-cyan-400 animate-spin" />
        <p className="text-sm text-slate-500">Securing your session...</p>
      </div>
    );
  }

  if (!user) return null;
  return <>{children}</>;
}
