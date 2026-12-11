import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth';
import { ToastProvider } from '@/components/Toast';
import { Protected } from '@/components/Protected';
import { AppLayout } from '@/layouts/AppLayout';
import Landing from '@/pages/Landing';
import Login from '@/pages/Login';

const Dashboard = lazy(() => import('@/pages/Dashboard'));
const BeforeFraud = lazy(() => import('@/pages/BeforeFraud'));
const AfterFraud = lazy(() => import('@/pages/AfterFraud'));
const GraphPage = lazy(() => import('@/pages/GraphPage'));
const IncidentHistory = lazy(() => import('@/pages/IncidentHistory'));
const IncidentDetail = lazy(() => import('@/pages/IncidentDetail'));
const About = lazy(() => import('@/pages/About'));
const Settings = lazy(() => import('@/pages/Settings'));
const Support = lazy(() => import('@/pages/Support'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route
                element={
                  <Protected>
                    <AppLayout />
                  </Protected>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/before-fraud" element={<BeforeFraud />} />
                <Route path="/after-fraud" element={<AfterFraud />} />
                <Route path="/graph" element={<GraphPage />} />
                <Route path="/incidents" element={<IncidentHistory />} />
                <Route path="/incidents/:id" element={<IncidentDetail />} />
                <Route path="/about" element={<About />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/support" element={<Support />} />
              </Route>
              <Route path="*" element={<Landing />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
