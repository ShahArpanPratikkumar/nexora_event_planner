import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthPage } from './pages/AuthPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { DashboardPage } from './pages/DashboardPage';
import { EventResultsPage } from './pages/EventResultsPage';
import { LandingPage } from './pages/LandingPage';
import { OrchestrationPage } from './pages/OrchestrationPage';

function parseLocation() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

function AppRouter() {
  const { user, loading } = useAuth();
  const [loc, setLoc] = useState(parseLocation);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setLoc({ pathname: url.pathname, search: url.search });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPop = () => setLoc(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const { pathname, search } = loc;

  // Protected route check
  const isProtected =
    pathname === '/dashboard' ||
    pathname === '/create-event' ||
    pathname.startsWith('/events/');

  useEffect(() => {
    if (!loading && isProtected && !user) {
      navigate('/login');
    }
  }, [loading, isProtected, user, navigate]);

  if (loading && isProtected) {
    return (
      <div className="min-h-screen bg-[#09090F] flex items-center justify-center text-sm text-slate-400">
        Loading NEXORA...
      </div>
    );
  }

  if (pathname === '/') {
    return <LandingPage onNavigate={navigate} />;
  }

  if (pathname === '/login') {
    if (user) {
      return <DashboardPage currentPath="/dashboard" onNavigate={navigate} />;
    }
    return <AuthPage mode="login" onNavigate={navigate} />;
  }

  if (pathname === '/register') {
    if (user) {
      return <DashboardPage currentPath="/dashboard" onNavigate={navigate} />;
    }
    return <AuthPage mode="register" onNavigate={navigate} />;
  }

  if (!user) {
    return <AuthPage mode="login" onNavigate={navigate} />;
  }

  if (pathname === '/dashboard') {
    const params = new URLSearchParams(search);
    return (
      <DashboardPage
        currentPath={pathname}
        activeView={params.get('view') || 'overview'}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/create-event') {
    return <CreateEventPage currentPath={pathname} onNavigate={navigate} />;
  }

  const orchestrateMatch = /^\/events\/([^/]+)\/orchestrate$/.exec(pathname);
  if (orchestrateMatch) {
    const params = new URLSearchParams(search);
    return (
      <OrchestrationPage
        eventId={decodeURIComponent(orchestrateMatch[1])}
        initialJobId={params.get('jobId')}
        currentPath={pathname}
        onNavigate={navigate}
      />
    );
  }

  const eventMatch = /^\/events\/([^/]+)$/.exec(pathname);
  if (eventMatch) {
    return (
      <EventResultsPage
        eventId={decodeURIComponent(eventMatch[1])}
        currentPath={pathname}
        onNavigate={navigate}
      />
    );
  }

  return <LandingPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppRouter />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
