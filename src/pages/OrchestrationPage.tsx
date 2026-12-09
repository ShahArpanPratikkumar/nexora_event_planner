import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, RefreshCcw } from 'lucide-react';
import type { EventRecord, OrchestrationJobState } from '../../lib/types';
import { useToast } from '../context/ToastContext';
import { api, subscribeToOrchestrationJob } from '../lib/api';
import { AgentStatus } from '../components/AgentStatus';
import { Sidebar } from '../components/Sidebar';
import { Button } from '../components/ui/Primitives';

interface OrchestrationPageProps {
  eventId: string;
  initialJobId?: string | null;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function OrchestrationPage({
  eventId,
  initialJobId,
  currentPath,
  onNavigate,
}: OrchestrationPageProps) {
  const { toast } = useToast();

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [job, setJob] = useState<OrchestrationJobState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let active = true;

    async function init() {
      setLoading(true);
      setError(null);
      try {
        const detail = await api.getEventDetail(eventId);
        if (!active) return;
        setEvent(detail.event);

        const targetJobId = initialJobId || detail.activeJob?.jobId;
        if (!targetJobId) {
          setLoading(false);
          return;
        }

        if (detail.activeJob && detail.activeJob.jobId === targetJobId) {
          setJob(detail.activeJob);
        }

        unsubscribe = subscribeToOrchestrationJob(
          targetJobId,
          (updatedJob) => {
            if (!active) return;
            setJob(updatedJob);
            setLoading(false);
          },
          (streamErr) => {
            if (!active) return;
            setError(streamErr.message);
            setLoading(false);
          },
        );
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load orchestration session.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [eventId, initialJobId]);

  const handleRestart = async () => {
    setRetrying(true);
    setError(null);
    try {
      const { job: nextJob } = await api.regeneratePlan(eventId);
      setJob(nextJob);
      onNavigate(`/events/${eventId}/orchestrate?jobId=${encodeURIComponent(nextJob.jobId)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not start AI orchestration.';
      setError(msg);
      toast({ title: 'Orchestration could not start', description: msg, variant: 'error' });
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070A] lg:flex">
      <Sidebar currentPath={currentPath} onNavigate={onNavigate} />

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07070A]/90 backdrop-blur-xl">
          <div className="mx-auto max-w-6xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => onNavigate(`/events/${eventId}`)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Event Results</span>
              </button>
              <h1 className="text-xl font-bold text-white mt-0.5">
                Live Agent Collaboration{event ? ` — ${event.eventName}` : ''}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {job?.status === 'completed' && (
                <Button onClick={() => onNavigate(`/events/${eventId}`)}>
                  <span>View Final Blueprint</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
              {job?.status === 'failed' && (
                <Button variant="secondary" loading={retrying} onClick={handleRestart}>
                  <RefreshCcw className="w-4 h-4" />
                  <span>Retry Orchestration</span>
                </Button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-8 space-y-6">
          {error && (
            <div className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/35 p-5 flex items-start gap-3 text-sm text-[#FCA5A5]">
              <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p className="font-medium">{error}</p>
                <Button size="sm" variant="secondary" loading={retrying} onClick={handleRestart}>
                  Try Again
                </Button>
              </div>
            </div>
          )}

          {loading && !job ? (
            <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-12 text-center">
              <p className="text-sm text-slate-300">Connecting to live agent orchestration stream...</p>
            </div>
          ) : job ? (
            <>
              <AgentStatus job={job} />

              {job.status === 'failed' && job.error && (
                <div className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/35 p-5 text-sm text-[#FCA5A5]">
                  <p className="font-semibold text-white">Server Execution Error</p>
                  <p className="mt-1">{job.error}</p>
                </div>
              )}

              {job.status === 'completed' && (
                <div className="rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/35 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Multi-agent plan finalized ({job.validationStatus})
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Mastermind, Workhorse, and Devil&apos;s Advocate completed {job.round} validation
                      round{job.round === 1 ? '' : 's'}. All schedule, budget, checklist, and risk
                      tabs are ready.
                    </p>
                  </div>
                  <Button onClick={() => onNavigate(`/events/${eventId}`)}>
                    <span>Open Event Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-12 text-center space-y-4">
              <p className="text-sm text-slate-300">
                No active orchestration job is running for this event right now.
              </p>
              <div className="flex items-center justify-center gap-3">
                <Button loading={retrying} onClick={handleRestart}>
                  Launch 3-Agent Orchestration
                </Button>
                <Button variant="secondary" onClick={() => onNavigate(`/events/${eventId}`)}>
                  Back to Event
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
