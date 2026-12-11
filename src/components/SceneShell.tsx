import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PageScene } from '@/components/scenes/PageScene';
import type { PageSceneKind } from '@/components/scenes/PageScene';

export function kindForPath(path: string): PageSceneKind {
  if (path.startsWith('/before-fraud')) return 'scanner';
  if (path.startsWith('/after-fraud')) return 'forensics';
  if (path.startsWith('/graph')) return 'network';
  if (path.startsWith('/incidents')) return 'investigation';
  if (path.startsWith('/dashboard')) return 'database';
  if (path.startsWith('/support')) return 'support';
  if (path.startsWith('/settings') || path.startsWith('/about')) return 'gateway';
  return 'network';
}

/**
 * Renders the page-specific 3D background behind the app layout content.
 * The scene is chosen from the current route; content sits above it (z-10)
 * and the scene itself ignores pointer events so nothing is blocked.
 */
export function SceneShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const kind = kindForPath(location.pathname);

  return (
    <div className="relative min-h-screen bg-navy-900">
      <Suspense fallback={null}>
        <PageScene key={kind} kind={kind} />
      </Suspense>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
