import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { EventWizard, type WizardSubmitPayload } from '../components/EventWizard';
import { DashboardSidebar } from '../components/Sidebar';
import { Button } from '../components/ui/Primitives';

interface CreateEventPageProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function CreateEventPage({ currentPath, onNavigate }: CreateEventPageProps) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (payload: WizardSubmitPayload) => {
    setSubmitting(true);
    try {
      const { event } = await api.createEvent(payload);
      toast({
        title: 'Event brief saved',
        description: 'Dispatching Mastermind, Workhorse, and Devil’s Advocate...',
        variant: 'info',
      });
      const { job } = await api.generatePlan(event.id);
      onNavigate(`/events/${event.id}/orchestrate?jobId=${encodeURIComponent(job.jobId)}`);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to create event or start AI orchestration.';
      toast({
        title: 'Could not launch orchestration',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070A] lg:flex">
      <DashboardSidebar currentPath={currentPath} onNavigate={onNavigate} />

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07070A]/90 backdrop-blur-xl">
          <div className="mx-auto max-w-4xl px-6 py-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Command Center / New Event Brief
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
              Create Event Blueprint
            </h1>
          </div>
        </header>

        <main className="mx-auto max-w-4xl px-6 py-8">
          {user?.isDemo ? (
            <div className="rounded-2xl bg-[#101016] border border-[#8B5CF6]/35 p-8 sm:p-10 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5 text-[#A78BFA]" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h2 className="text-xl font-bold text-white">Sign In Required to Create Events</h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  You are currently viewing the Limited Demo Workspace. Sign in or create a free account to build custom events and run live 3-agent AI orchestration.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  onClick={async () => {
                    await logout();
                    onNavigate('/login');
                  }}
                >
                  Sign In / Create Account
                </Button>
                <Button variant="secondary" onClick={() => onNavigate('/dashboard')}>
                  Back to Demo Blueprints
                </Button>
              </div>
            </div>
          ) : (
            <EventWizard submitting={submitting} onSubmit={handleSubmit} />
          )}
        </main>
      </div>
    </div>
  );
}
