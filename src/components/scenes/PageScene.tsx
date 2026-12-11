import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const HomeScene = lazy(() => import('./HomeScene'));
const ScannerScene = lazy(() => import('./ScannerScene'));
const ForensicsScene = lazy(() => import('./ForensicsScene'));
const NetworkScene = lazy(() => import('./NetworkScene'));
const InvestigationScene = lazy(() => import('./InvestigationScene'));
const GatewayScene = lazy(() => import('./GatewayScene'));
const DatabaseScene = lazy(() => import('./DatabaseScene'));
const SupportScene = lazy(() => import('./SupportScene'));

export type PageSceneKind = 'home' | 'scanner' | 'forensics' | 'network' | 'investigation' | 'gateway' | 'database' | 'support';

function Fallback() {
  return <div className="absolute inset-0 bg-navy-900" />;
}

export function PageScene({ kind }: { kind: PageSceneKind }) {
  const [reduced, setReduced] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (window.matchMedia) setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  if (reduced) {
    return (
      <div
        aria-hidden
        className="absolute inset-0 grid-bg pointer-events-none opacity-60"
      />
    );
  }

  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none" key={location.key}>
      <Suspense fallback={<Fallback />}>
        {kind === 'home' && <HomeScene />}
        {kind === 'scanner' && <ScannerScene />}
        {kind === 'forensics' && <ForensicsScene />}
        {kind === 'network' && <NetworkScene />}
        {kind === 'investigation' && <InvestigationScene />}
        {kind === 'gateway' && <GatewayScene />}
        {kind === 'database' && <DatabaseScene />}
        {kind === 'support' && <SupportScene />}
      </Suspense>
    </div>
  );
}
