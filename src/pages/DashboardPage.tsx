import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Cpu,
  Database,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EVENT_TYPES, type EventType } from '../../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, type EnrichedEvent } from '../lib/api';
import { daysUntil, formatCurrency, formatDate } from '../lib/utils';
import { ActivityFeed, type ActivityFeedItem } from '../components/ActivityFeed';
import { AgentCard } from '../components/AgentCard';
import { AgentVisualization } from '../components/AgentVisualization';
import { EventCard } from '../components/EventCard';
import { DashboardSidebar } from '../components/Sidebar';
import { Button, ProgressBar, Skeleton } from '../components/ui/Primitives';

interface DashboardPageProps {
  currentPath: string;
  activeView?: string;
  onNavigate: (path: string) => void;
}

export function DashboardPage({ currentPath, activeView = 'overview', onNavigate }: DashboardPageProps) {
  const { user, systemStatus } = useAuth();
  const { toast } = useToast();

  const [events, setEvents] = useState<EnrichedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'planned' | 'draft'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | EventType>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'date-asc' | 'budget-desc' | 'name-asc'>('recent');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getEvents();
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleDuplicate = async (eventId: string) => {
    if (user?.isDemo) {
      toast({
        title: 'Sign in required',
        description: 'Demo Mode is read-only. Sign in with Google or email to duplicate events.',
        variant: 'info',
      });
      return;
    }
    try {
      const { event: cloned } = await api.duplicateEvent(eventId);
      const enrichedClone: EnrichedEvent = {
        ...cloned,
        latestPlanSummary: null,
        checklistProgress: { completed: 0, total: 0 },
      };
      setEvents((prev) => [enrichedClone, ...prev]);
      toast({
        title: 'Event duplicated',
        description: `Created "${cloned.eventName}" as a new draft.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Could not duplicate event',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  const handleDelete = async (eventId: string) => {
    const target = events.find((e) => e.id === eventId);
    try {
      await api.deleteEvent(eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      toast({
        title: 'Event deleted',
        description: target ? `"${target.eventName}" has been removed.` : undefined,
        variant: 'info',
      });
    } catch (err) {
      toast({
        title: 'Could not delete event',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  const metrics = useMemo(() => {
    const totalEvents = events.length;
    const totalBudget = events.reduce((acc, e) => acc + e.totalBudget, 0);
    const totalAllocated = events.reduce((acc, e) => acc + (e.latestPlanSummary?.totalAllocated ?? 0), 0);
    const upcomingEvents = events.filter((e) => daysUntil(e.eventDate) >= 0);
    const totalReviews = events.reduce((acc, e) => acc + (e.latestPlanSummary?.reviewCount ?? 0), 0);
    const approvedCount = events.filter(
      (e) => e.latestPlanSummary?.validationStatus === 'Approved',
    ).length;
    const primaryCurrency = events[0]?.preferences.currency || 'USD';
    return {
      totalEvents,
      totalBudget,
      totalAllocated,
      upcomingEvents,
      totalReviews,
      approvedCount,
      primaryCurrency,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = events.filter((e) => {
      if (statusFilter === 'planned' && !e.latestPlanSummary) return false;
      if (statusFilter === 'draft' && e.latestPlanSummary) return false;
      if (typeFilter !== 'all' && e.eventType !== typeFilter) return false;
      if (!q) return true;
      return (
        e.eventName.toLowerCase().includes(q) ||
        e.eventType.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-asc') return a.eventDate.localeCompare(b.eventDate);
      if (sortBy === 'budget-desc') return b.totalBudget - a.totalBudget;
      if (sortBy === 'name-asc') return a.eventName.localeCompare(b.eventName);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [events, search, statusFilter, typeFilter, sortBy]);

  const activityItems: ActivityFeedItem[] = useMemo(() => {
    const list: ActivityFeedItem[] = [];
    for (const ev of events) {
      if (ev.latestPlanSummary) {
        list.push({
          id: `plan-${ev.latestPlanSummary.id}`,
          agent: ev.latestPlanSummary.validationStatus === 'Approved' ? 'devilsAdvocate' : 'orchestrator',
          title: `${ev.eventName} · v${ev.latestPlanSummary.version}`,
          detail: `Validated as ${ev.latestPlanSummary.validationStatus} after ${ev.latestPlanSummary.reviewCount} audit round(s).`,
          timestamp: ev.latestPlanSummary.generatedAt,
          level: ev.latestPlanSummary.validationStatus === 'Approved' ? 'success' : 'warning',
          eventId: ev.id,
        });
      } else {
        list.push({
          id: `draft-${ev.id}`,
          agent: 'mastermind',
          title: `${ev.eventName} · Draft`,
          detail: 'Awaiting multi-agent orchestration run.',
          timestamp: ev.updatedAt,
          level: 'info',
          eventId: ev.id,
        });
      }
    }
    return list.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 6);
  }, [events]);

  const viewTitle =
    activeView === 'events'
      ? 'My Events'
      : activeView === 'agents'
        ? 'AI Agents Architecture'
        : activeView === 'analytics'
          ? 'Portfolio Analytics'
          : activeView === 'settings'
            ? 'Workspace Settings'
            : `Welcome back, ${user?.name?.split(' ')[0] || 'Organizer'}`;

  return (
    <div className="min-h-screen bg-[#07070A] lg:flex">
      <DashboardSidebar currentPath={currentPath} activeView={activeView} onNavigate={onNavigate} />

      <div className="flex-1 min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07070A]/90 backdrop-blur-xl">
          <div className="mx-auto max-w-7xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Command Center / {activeView}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5">{viewTitle}</h1>
            </div>
            <div className="flex items-center gap-3">
              {systemStatus && (
                <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#101016] border border-white/[0.08] px-3 py-1.5 text-[11px] font-mono text-slate-300">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      systemStatus.aiConfigured ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'
                    }`}
                  />
                  <span>
                    {systemStatus.aiConfigured ? systemStatus.model : 'AI Key Missing'} ·{' '}
                    {systemStatus.dbMode.toUpperCase()}
                  </span>
                </div>
              )}
              <Button onClick={() => onNavigate('/create-event')}>
                <CalendarPlus className="w-4 h-4" />
                <span>Create Event</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
          {/* System / Demo Banner */}
          {user?.isDemo && (
            <div className="rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <p className="text-slate-200">
                <strong className="text-white">Demo Workspace:</strong> Preloaded sample event blueprints are active. Create your own event or sign up anytime.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="font-medium text-[#A78BFA] hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Create Personal Account
              </button>
            </div>
          )}

          {systemStatus && !systemStatus.aiConfigured && (
            <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-5 py-3.5 text-xs text-amber-100">
              <strong className="text-[#F59E0B]">AI API Key Not Configured:</strong> Set{' '}
              <code className="font-mono bg-black/30 px-1.5 py-0.5 rounded">GEMINI_API_KEY</code> on the server to run live orchestration. Demo blueprints remain inspectable.
            </div>
          )}

          {/* VIEW: AI AGENTS */}
          {activeView === 'agents' && (
            <section className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-lg font-semibold text-white">Autonomous Trio Architecture</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Every event plan is synthesized through three independent specialists with bounded 2-round self-correction.
                  </p>
                </div>
                <Button onClick={() => onNavigate('/create-event')}>
                  <Sparkles className="w-4 h-4" />
                  <span>Run Trio on New Event</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-7">
                  <AgentVisualization />
                </div>
                <div className="xl:col-span-5 rounded-2xl bg-[#101016] border border-white/[0.08] p-6 space-y-5">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#A78BFA]">
                      Execution Protocol
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">
                      Structured JSON & Validation Loop
                    </h3>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      { step: '01', name: 'Mastermind', desc: 'Builds phased strategy, role owners & HH:MM schedule', color: 'text-[#A78BFA]' },
                      { step: '02', name: 'Workhorse', desc: 'Enforces 9-category budget math & creates due-dated tasks', color: 'text-[#22D3EE]' },
                      { step: '03', name: "Devil's Advocate", desc: 'Audits overlaps, thin reserves & venue blind spots', color: 'text-[#F59E0B]' },
                      { step: '04', name: 'Self-Correction', desc: 'Routes blocking issues back to Mastermind or Workhorse', color: 'text-[#22C55E]' },
                    ].map((row) => (
                      <div key={row.step} className="flex items-start gap-3 rounded-xl bg-[#07070A] border border-white/[0.06] p-3.5">
                        <span className={`font-mono font-semibold ${row.color}`}>{row.step}</span>
                        <div>
                          <p className="font-semibold text-white">{row.name}</p>
                          <p className="mt-0.5 text-slate-400">{row.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <AgentCard role="mastermind" index={0} />
                <AgentCard role="workhorse" index={1} />
                <AgentCard role="devilsAdvocate" index={2} />
              </div>
            </section>
          )}

          {/* VIEW: ANALYTICS */}
          {activeView === 'analytics' && (
            <section className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Total Events</p>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">{metrics.totalEvents}</p>
                </div>
                <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Combined Budget Cap</p>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                    {formatCurrency(metrics.totalBudget, metrics.primaryCurrency)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Approved Plans</p>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#22C55E]">
                    {metrics.approvedCount} / {metrics.totalEvents}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Adversarial Audits Run</p>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F59E0B]">
                    {metrics.totalReviews}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#A78BFA]" />
                  Event Readiness & Checklist Completion
                </h2>
                {events.length === 0 ? (
                  <p className="text-xs text-slate-400">No events available for analytics yet.</p>
                ) : (
                  <div className="space-y-4">
                    {events.map((ev) => (
                      <div key={ev.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/events/${ev.id}`)}
                            className="font-medium text-white hover:text-[#A78BFA] cursor-pointer"
                          >
                            {ev.eventName}
                          </button>
                          <span className="font-mono text-slate-400">
                            {ev.checklistProgress.completed}/{ev.checklistProgress.total} tasks
                          </span>
                        </div>
                        <ProgressBar
                          value={ev.checklistProgress.completed}
                          max={Math.max(ev.checklistProgress.total, 1)}
                          color={
                            ev.checklistProgress.total > 0 &&
                            ev.checklistProgress.completed === ev.checklistProgress.total
                              ? 'green'
                              : 'violet'
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VIEW: SETTINGS */}
          {activeView === 'settings' && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-6 space-y-4">
                <h2 className="text-base font-semibold text-white">Organizer Profile</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-slate-400">Name</span>
                    <span className="text-white font-medium">{user?.name}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-slate-400">Email</span>
                    <span className="text-white font-mono text-xs">{user?.email}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-400">Account Mode</span>
                    <span className="text-[#A78BFA] font-medium">{user?.isDemo ? 'Demo Workspace' : 'Standard'}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-6 space-y-4">
                <h2 className="text-base font-semibold text-white">Runtime Telemetry</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-slate-400 flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-[#A78BFA]" /> AI Provider
                    </span>
                    <span className="font-mono text-xs text-white">
                      {systemStatus?.aiConfigured ? `${systemStatus.provider} (${systemStatus.model})` : 'Not configured'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400 flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#22D3EE]" /> Persistence
                    </span>
                    <span className="font-mono text-xs text-white uppercase">
                      {systemStatus?.dbMode || 'local'}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VIEW: OVERVIEW & MY EVENTS */}
          {(activeView === 'overview' || activeView === 'events') && (
            <>
              {/* KPI Strip + Portfolio Intelligence (Overview) */}
              {activeView === 'overview' && (
                <div className="space-y-4">
                  <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                      <p className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Total Events</span>
                        <CalendarClock className="w-4 h-4 text-[#A78BFA]" />
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                        {loading ? '—' : metrics.totalEvents}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {metrics.upcomingEvents.length} upcoming
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                      <p className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Managed Budget</span>
                        <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                        {loading ? '—' : formatCurrency(metrics.totalBudget, metrics.primaryCurrency)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatCurrency(metrics.totalAllocated, metrics.primaryCurrency)} allocated
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                      <p className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Validated Plans</span>
                        <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                        {loading ? '—' : metrics.approvedCount}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Approved by Devil&apos;s Advocate</p>
                    </div>

                    <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5">
                      <p className="text-xs text-slate-400 flex items-center justify-between">
                        <span>AI Audit Rounds</span>
                        <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                        {loading ? '—' : metrics.totalReviews}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Self-correction cycles run</p>
                    </div>
                  </section>

                  {!loading && events.length > 0 && (
                    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white">Portfolio Budget Utilization</span>
                          <span className="font-mono text-[#22D3EE]">
                            {metrics.totalBudget > 0
                              ? `${Math.min(100, Math.round((metrics.totalAllocated / metrics.totalBudget) * 100))}% allocated`
                              : '0%'}
                          </span>
                        </div>
                        <ProgressBar
                          value={metrics.totalAllocated}
                          max={Math.max(metrics.totalBudget, 1)}
                          color="cyan"
                        />
                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>Allocated: {formatCurrency(metrics.totalAllocated, metrics.primaryCurrency)}</span>
                          <span>Cap: {formatCurrency(metrics.totalBudget, metrics.primaryCurrency)}</span>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white">Overall Checklist Readiness</span>
                          <span className="font-mono text-[#22C55E]">
                            {events.reduce((s, e) => s + e.checklistProgress.completed, 0)} /{' '}
                            {events.reduce((s, e) => s + e.checklistProgress.total, 0)} tasks
                          </span>
                        </div>
                        <ProgressBar
                          value={events.reduce((s, e) => s + e.checklistProgress.completed, 0)}
                          max={Math.max(events.reduce((s, e) => s + e.checklistProgress.total, 0), 1)}
                          color="green"
                        />
                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>Approved: {metrics.approvedCount}</span>
                          <span>Total Plans: {metrics.totalEvents}</span>
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* Search, Filter & Sort */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px] max-w-md">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search events by name, type, or location..."
                    className="w-full h-10 rounded-lg bg-[#101016] border border-white/10 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#8B5CF6]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Filter by event type"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as 'all' | EventType)}
                    className="h-10 rounded-lg bg-[#101016] border border-white/10 px-3 text-xs text-slate-200 focus:border-[#8B5CF6] focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Types</option>
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort events"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'recent' | 'date-asc' | 'budget-desc' | 'name-asc')}
                    className="h-10 rounded-lg bg-[#101016] border border-white/10 px-3 text-xs text-slate-200 focus:border-[#8B5CF6] focus:outline-none cursor-pointer"
                  >
                    <option value="recent">Sort: Recently Created</option>
                    <option value="date-asc">Sort: Soonest Date</option>
                    <option value="budget-desc">Sort: Highest Budget</option>
                    <option value="name-asc">Sort: Name (A–Z)</option>
                  </select>
                  <div className="flex items-center gap-1.5 rounded-lg bg-[#101016] border border-white/[0.08] p-1 text-xs">
                    {(['all', 'planned', 'draft'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setStatusFilter(tab)}
                        className={`px-3 py-1.5 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                          statusFilter === tab
                            ? 'bg-[#8B5CF6] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Error state */}
              {error && (
                <div className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 p-4 flex items-center gap-3 text-sm text-[#FCA5A5]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Main Grid: Events + Right Command Rail (Upcoming & AI Feed) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                <div className={activeView === 'overview' ? 'xl:col-span-8 space-y-4' : 'xl:col-span-12 space-y-4'}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                      {activeView === 'overview' ? 'Recent Event Plans' : 'All Events'}
                    </h2>
                    <span className="font-mono text-xs text-slate-500">
                      {filteredEvents.length} shown
                    </span>
                  </div>

                  {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="rounded-2xl bg-[#101016] border border-white/[0.08] p-6 space-y-4">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-6 w-3/4" />
                          <Skeleton className="h-4 w-1/2" />
                          <Skeleton className="h-10 w-full" />
                        </div>
                      ))}
                    </div>
                  ) : filteredEvents.length === 0 ? (
                    <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-12 text-center space-y-4">
                      <Bot className="w-10 h-10 text-[#A78BFA] mx-auto" />
                      <div>
                        <h3 className="text-base font-semibold text-white">No events match your filter</h3>
                        <p className="mt-1 text-xs text-slate-400">
                          Launch a new 5-step event brief and let the three agents build your plan.
                        </p>
                      </div>
                      <Button onClick={() => onNavigate('/create-event')}>
                        <CalendarPlus className="w-4 h-4" />
                        <span>Create Your First Event</span>
                      </Button>
                    </div>
                  ) : (
                    <div className={activeView === 'overview' ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'}>
                      {filteredEvents.map((ev) => (
                        <EventCard
                          key={ev.id}
                          event={ev}
                          onOpen={(id) => onNavigate(`/events/${id}`)}
                          onDuplicate={handleDuplicate}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {activeView === 'overview' && (
                  <aside className="xl:col-span-4 space-y-6">
                    {/* Upcoming Events */}
                    <div className="space-y-3">
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                        Upcoming Schedule
                      </h2>
                      <div className="rounded-2xl bg-[#101016] border border-white/[0.08] divide-y divide-white/[0.06]">
                        {metrics.upcomingEvents.length === 0 ? (
                          <p className="p-5 text-xs text-slate-400">No upcoming events scheduled.</p>
                        ) : (
                          metrics.upcomingEvents.slice(0, 4).map((ev) => {
                            const d = daysUntil(ev.eventDate);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => onNavigate(`/events/${ev.id}`)}
                                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-white truncate">{ev.eventName}</p>
                                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                                    {formatDate(ev.eventDate)} · {ev.guestCount} guests
                                  </p>
                                </div>
                                <span className="font-mono text-[11px] text-[#A78BFA] shrink-0 flex items-center gap-1">
                                  {d === 0 ? 'Today' : `${d}d`}
                                  <ArrowRight className="w-3 h-3" />
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* AI Activity Feed */}
                    <div className="space-y-3">
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                        AI Activity Feed
                      </h2>
                      <ActivityFeed
                        items={activityItems}
                        onSelectEvent={(id) => onNavigate(`/events/${id}`)}
                      />
                    </div>
                  </aside>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
