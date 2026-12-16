import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BrainCircuit,
  Calculator,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  Mail,
  Pencil,
  Play,
  Plus,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  BUDGET_CATEGORIES,
  BUDGET_FLEXIBILITIES,
  EVENT_FORMATS,
  EVENT_TYPES,
  type BudgetCategory,
  type BudgetExpenseRecord,
  type BudgetFlexibility,
  type ChecklistTaskRecord,
  type EventFormat,
  type EventType,
  type PriorityLevel,
} from '../../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError, type EventDetailResponse } from '../lib/api';
import { exportChecklistToCsv, exportExpensesToCsv, exportScheduleToIcs } from '../lib/exportUtils';
import { exportEventPlanToPdf } from '../lib/pdfExport';
import { cn, formatCurrency, formatDate, formatDateTime } from '../lib/utils';
import { BudgetCard } from '../components/BudgetCard';
import { BudgetChart } from '../components/BudgetChart';
import { Checklist } from '../components/Checklist';
import { RiskCard } from '../components/RiskCard';
import { Sidebar } from '../components/Sidebar';
import { Timeline } from '../components/Timeline';
import { Button, Input, Modal, Select, Textarea } from '../components/ui/Primitives';

interface EventResultsPageProps {
  eventId: string;
  currentPath: string;
  onNavigate: (path: string) => void;
}

type ResultTab = 'overview' | 'schedule' | 'budget' | 'checklist' | 'risks' | 'activity';

const TABS: Array<{ id: ResultTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'budget', label: 'Budget' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'risks', label: 'Risk Intelligence' },
  { id: 'activity', label: 'Agent History' },
];

export function EventResultsPage({ eventId, currentPath, onNavigate }: EventResultsPageProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [detail, setDetail] = useState<EventDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('overview');

  const [regenerating, setRegenerating] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Edit event modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    eventName: '',
    eventType: 'Conference' as EventType,
    eventDate: '',
    startTime: '',
    endTime: '',
    guestCount: '100',
    location: '',
    eventFormat: 'Indoor' as EventFormat,
    totalBudget: '10000',
    budgetFlexibility: 'Moderate' as BudgetFlexibility,
    specialInstructions: '',
  });

  // Add/Edit expense modal state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<BudgetExpenseRecord | null>(null);
  const [outreachModalOpen, setOutreachModalOpen] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    category: 'Venue' as BudgetCategory,
    title: '',
    amount: '',
    vendor: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getEventDetail(eventId);
      setDetail(res);
      const ev = res.event;
      setEditForm({
        eventName: ev.eventName,
        eventType: ev.eventType,
        eventDate: ev.eventDate,
        startTime: ev.startTime,
        endTime: ev.endTime,
        guestCount: String(ev.guestCount),
        location: ev.location,
        eventFormat: ev.eventFormat,
        totalBudget: String(ev.totalBudget),
        budgetFlexibility: ev.preferences.budgetFlexibility,
        specialInstructions: ev.preferences.specialInstructions || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load event details.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleLaunchOrchestration = async (isRegenerate: boolean) => {
    setRegenerating(true);
    try {
      const { job } = isRegenerate
        ? await api.regeneratePlan(eventId)
        : await api.generatePlan(eventId);
      toast({
        title: isRegenerate ? 'Regenerating event plan' : 'Agents started',
        description: 'Live multi-agent collaboration is running on the server.',
        variant: 'info',
      });
      onNavigate(`/events/${eventId}/orchestrate?jobId=${encodeURIComponent(job.jobId)}`);
    } catch (err) {
      toast({
        title: 'AI orchestration unavailable',
        description: err instanceof Error ? err.message : 'Could not launch agents.',
        variant: 'error',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const handleStandaloneReview = async () => {
    setReviewing(true);
    try {
      await api.reviewPlan(eventId);
      await loadDetail();
      toast({
        title: "Devil's Advocate audit complete",
        description: 'Risk report and validation status have been refreshed.',
        variant: 'success',
      });
      setActiveTab('risks');
    } catch (err) {
      toast({
        title: 'Review failed',
        description: err instanceof Error ? err.message : 'Could not run Devil’s Advocate review.',
        variant: 'error',
      });
    } finally {
      setReviewing(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const bundle = await api.exportEvent(eventId);
      exportEventPlanToPdf(bundle);
      toast({
        title: 'PDF Blueprint Downloaded',
        description: 'Includes event details, schedule, budget breakdown, checklist, and risk report.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Could not generate PDF.',
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleSaveEventEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await api.updateEvent(eventId, {
        eventName: editForm.eventName.trim(),
        eventType: editForm.eventType,
        eventDate: editForm.eventDate,
        startTime: editForm.startTime,
        endTime: editForm.endTime,
        guestCount: Number(editForm.guestCount),
        location: editForm.location.trim(),
        eventFormat: editForm.eventFormat,
        totalBudget: Number(editForm.totalBudget),
        preferences: {
          ...detail!.event.preferences,
          budgetFlexibility: editForm.budgetFlexibility,
          specialInstructions: editForm.specialInstructions.trim(),
        },
      });
      await loadDetail();
      setEditModalOpen(false);
      toast({
        title: 'Event updated',
        description: 'You can regenerate the AI plan to reflect your updated parameters.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Check your form values.',
        variant: 'error',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  // Checklist Handlers
  const handleToggleChecklist = async (task: ChecklistTaskRecord) => {
    const res = await api.updateChecklistTask(task.id, { completed: !task.completed });
    setDetail((prev) =>
      prev
        ? { ...prev, checklist: prev.checklist.map((t) => (t.id === task.id ? res.task : t)) }
        : prev,
    );
  };

  const handleAddChecklist = async (payload: {
    title: string;
    description: string;
    priority: PriorityLevel;
    dueDate: string;
    assignedRole: string;
    category: string;
  }) => {
    const res = await api.createChecklistTask({ eventId, ...payload });
    setDetail((prev) => (prev ? { ...prev, checklist: [...prev.checklist, res.task] } : prev));
    toast({ title: 'Task added', variant: 'success' });
  };

  const handleEditChecklist = async (
    taskId: string,
    payload: {
      title: string;
      description: string;
      priority: PriorityLevel;
      dueDate: string;
      assignedRole: string;
      category: string;
    },
  ) => {
    const res = await api.updateChecklistTask(taskId, payload);
    setDetail((prev) =>
      prev
        ? { ...prev, checklist: prev.checklist.map((t) => (t.id === taskId ? res.task : t)) }
        : prev,
    );
    toast({ title: 'Task updated', variant: 'success' });
  };

  const handleDeleteChecklist = async (taskId: string) => {
    await api.deleteChecklistTask(taskId);
    setDetail((prev) =>
      prev ? { ...prev, checklist: prev.checklist.filter((t) => t.id !== taskId) } : prev,
    );
    toast({ title: 'Task removed', variant: 'info' });
  };

  // Budget Expense Handlers
  const openAddExpenseModal = () => {
    setEditingExpense(null);
    setExpenseForm({
      category: 'Venue',
      title: '',
      amount: '',
      vendor: '',
      date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    setExpenseModalOpen(true);
  };

  const openEditExpenseModal = (expense: BudgetExpenseRecord) => {
    setEditingExpense(expense);
    setExpenseForm({
      category: expense.category,
      title: expense.title,
      amount: String(expense.amount),
      vendor: expense.vendor,
      date: expense.date,
      notes: expense.notes,
    });
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(expenseForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({ title: 'Enter a valid expense amount greater than zero', variant: 'error' });
      return;
    }
    setSavingExpense(true);
    try {
      const payload = {
        category: expenseForm.category,
        title: expenseForm.title.trim(),
        amount,
        vendor: expenseForm.vendor.trim(),
        date: expenseForm.date,
        notes: expenseForm.notes.trim(),
      };
      if (editingExpense) {
        const { expense } = await api.updateExpense(editingExpense.id, payload);
        setDetail((prev) =>
          prev
            ? { ...prev, expenses: prev.expenses.map((x) => (x.id === editingExpense.id ? expense : x)) }
            : prev,
        );
        toast({ title: 'Expense updated', variant: 'success' });
      } else {
        const { expense } = await api.createExpense({
          eventId,
          ...payload,
        });
        setDetail((prev) => (prev ? { ...prev, expenses: [expense, ...prev.expenses] } : prev));
        toast({ title: 'Actual expense recorded', variant: 'success' });
      }
      setExpenseModalOpen(false);
      setEditingExpense(null);
      setExpenseForm({
        category: 'Venue',
        title: '',
        amount: '',
        vendor: '',
        date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
    } catch (err) {
      toast({
        title: 'Could not save expense',
        description: err instanceof Error ? err.message : 'Check input values.',
        variant: 'error',
      });
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (expense: BudgetExpenseRecord) => {
    try {
      await api.deleteExpense(expense.id);
      setDetail((prev) =>
        prev ? { ...prev, expenses: prev.expenses.filter((x) => x.id !== expense.id) } : prev,
      );
      toast({ title: 'Expense deleted', variant: 'info' });
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  const actualByCategory = useMemo(() => {
    const map = new Map<BudgetCategory, number>();
    if (!detail) return map;
    for (const exp of detail.expenses) {
      map.set(exp.category, (map.get(exp.category) ?? 0) + exp.amount);
    }
    return map;
  }, [detail]);

  const totalActualSpent = useMemo(() => {
    if (!detail) return 0;
    return detail.expenses.reduce((sum, e) => sum + e.amount, 0);
  }, [detail]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07070A] lg:flex">
        <Sidebar currentPath={currentPath} onNavigate={onNavigate} />
        <div className="flex-1 p-8 max-w-7xl mx-auto space-y-6">
          <div className="h-12 w-72 rounded-xl bg-[#101016] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-[#101016] animate-pulse" />
            ))}
          </div>
          <div className="h-80 rounded-2xl bg-[#101016] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="min-h-screen bg-[#07070A] lg:flex">
        <Sidebar currentPath={currentPath} onNavigate={onNavigate} />
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="rounded-2xl bg-[#101016] border border-[#EF4444]/35 p-8 max-w-md text-center space-y-4">
            <p className="text-sm font-medium text-[#FCA5A5]">{error || 'Event not found.'}</p>
            <Button variant="secondary" onClick={() => onNavigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { event, plan, checklist, expenses, planHistory } = detail;
  const currency = event.preferences.currency;

  const statusVisual = !plan
    ? { label: 'Awaiting AI Plan', color: 'text-slate-300', Icon: Play }
    : plan.validationStatus === 'Approved'
      ? { label: 'Approved', color: 'text-[#22C55E]', Icon: CheckCircle2 }
      : plan.validationStatus === 'Approved with warnings'
        ? { label: 'Approved with warnings', color: 'text-[#F59E0B]', Icon: AlertTriangle }
        : { label: 'Needs attention', color: 'text-[#EF4444]', Icon: AlertTriangle };

  const StatusIcon = statusVisual.Icon;

  return (
    <div className="min-h-screen bg-[#07070A] lg:flex">
      <Sidebar currentPath={currentPath} onNavigate={onNavigate} />

      <div className="flex-1 min-w-0">
        {/* Sticky Event Header */}
        <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#07070A]/90 backdrop-blur-xl">
          <div className="mx-auto max-w-7xl px-6 py-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </button>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
                    {event.eventName}
                  </h1>
                  <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold', statusVisual.color)}>
                    <StatusIcon className="w-4 h-4 shrink-0" />
                    <span>{statusVisual.label}</span>
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  <span>{event.eventType}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{formatDate(event.eventDate)}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">
                    {event.startTime}–{event.endTime}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{event.location}</span>
                  {plan?.isDemoData && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#A78BFA]">Demo Sample Blueprint</span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (user?.isDemo) {
                      toast({
                        title: 'Sign in required',
                        description: 'Demo Mode is read-only. Sign in with Google or email to edit events.',
                        variant: 'info',
                      });
                      return;
                    }
                    setEditModalOpen(true);
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Event</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={regenerating}
                  onClick={() => {
                    if (user?.isDemo) {
                      toast({
                        title: 'Sign in required',
                        description: 'Demo Mode is read-only. Sign in with Google or email to run live AI.',
                        variant: 'info',
                      });
                      return;
                    }
                    void handleLaunchOrchestration(Boolean(plan));
                  }}
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  <span>{plan ? 'Regenerate Plan' : 'Generate Plan'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!plan}
                  onClick={async () => {
                    if (!plan) return;
                    const brief = [
                      `# ${event.eventName}`,
                      `- **Type:** ${event.eventType} (${event.eventFormat})`,
                      `- **Date:** ${formatDate(event.eventDate)} · ${event.startTime}–${event.endTime}`,
                      `- **Location:** ${event.location} · ${event.guestCount} guests`,
                      `- **Budget:** ${formatCurrency(event.totalBudget, currency)} (Allocated: ${formatCurrency(plan.workhorseOutput.totalAllocated, currency)})`,
                      `- **Validation:** ${plan.validationStatus} (${plan.reviewCount} audit rounds)`,
                      '',
                      `## Strategy`,
                      plan.mastermindOutput.eventStrategy,
                      '',
                      `## Devil's Advocate Assessment`,
                      plan.devilsAdvocateOutput.overallAssessment,
                    ].join('\n');
                    try {
                      await navigator.clipboard.writeText(brief);
                      toast({ title: 'Executive brief copied to clipboard', variant: 'success' });
                    } catch {
                      toast({ title: 'Could not access clipboard', variant: 'error' });
                    }
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Brief</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!plan}
                  onClick={() => setOutreachModalOpen(true)}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Outreach</span>
                </Button>
                <Button size="sm" loading={exporting} onClick={handleExportPdf}>
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Export PDF</span>
                </Button>
              </div>
            </div>

            {/* 6-Tab Navigation */}
            <nav
              aria-label="Event blueprint sections"
              className="flex items-center gap-1 overflow-x-auto pb-0.5"
            >
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      active
                        ? 'bg-[#8B5CF6]/15 text-white border border-[#8B5CF6]/35'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-6 py-8">
          {!plan && activeTab !== 'checklist' ? (
            <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-12 text-center space-y-4">
              <h2 className="text-lg font-semibold text-white">No AI Blueprint Generated Yet</h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Launch Mastermind, Workhorse, and Devil&apos;s Advocate to generate your
                chronological schedule, verified 9-category budget, checklist, and risk audit.
              </p>
              <Button loading={regenerating} onClick={() => void handleLaunchOrchestration(false)}>
                <Play className="w-4 h-4" />
                <span>Run 3-Agent Orchestration</span>
              </Button>
            </div>
          ) : null}

          {/* =============================================================== */}
          {/* TAB 1: OVERVIEW                                                 */}
          {/* =============================================================== */}
          {activeTab === 'overview' && plan && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Guest Capacity</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-white">
                    {event.guestCount.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{event.eventFormat} format</p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Total Budget</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-white">
                    {formatCurrency(plan.workhorseOutput.totalBudget, currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{event.preferences.budgetFlexibility} cap</p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Estimated Spend</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#22D3EE]">
                    {formatCurrency(plan.workhorseOutput.totalEstimated, currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    {formatCurrency(plan.workhorseOutput.estimatedCostPerGuest, currency)} / guest
                  </p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Remaining Unallocated</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#22C55E]">
                    {formatCurrency(plan.workhorseOutput.remainingBudget, currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Strictly within ceiling</p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Validation Status</p>
                  <p className={cn('mt-1.5 text-sm font-semibold flex items-center gap-1.5', statusVisual.color)}>
                    <StatusIcon className="w-4 h-4 shrink-0" />
                    <span>{plan.validationStatus}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    v{plan.version} · {plan.reviewCount} audit round{plan.reviewCount === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-white">Executive AI Strategy Summary</h2>
                    <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                      {plan.mastermindOutput.eventStrategy}
                    </p>
                  </div>

                  <div className="pt-5 border-t border-white/[0.07]">
                    <h3 className="text-xs font-semibold text-slate-300">Key Strategic Objectives</h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-300">
                      {plan.mastermindOutput.keyObjectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-[#A78BFA] mt-0.5">0{idx + 1}.</span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 border-t border-white/[0.07]">
                    <h3 className="text-xs font-semibold text-slate-300">Financial & Risk Assessment</h3>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {plan.workhorseOutput.summary}
                    </p>
                    <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                      {plan.riskAnalysis.summary}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-6">
                  <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6">
                    <h3 className="text-sm font-semibold text-white">Team Responsibilities</h3>
                    <div className="mt-4 divide-y divide-white/[0.06]">
                      {plan.mastermindOutput.responsibilities.map((r) => (
                        <div key={r.role} className="py-3 first:pt-0 last:pb-0">
                          <p className="text-xs font-semibold text-[#A78BFA]">{r.role}</p>
                          <p className="mt-0.5 text-xs text-slate-300">{r.scope}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6">
                    <h3 className="text-sm font-semibold text-white">Essential Resources</h3>
                    <ul className="mt-3 space-y-2 text-xs text-slate-300">
                      {plan.mastermindOutput.essentialResources.map((res, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#22D3EE] shrink-0" />
                          <span>{res}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: SCHEDULE                                                 */}
          {/* =============================================================== */}
          {activeTab === 'schedule' && plan && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">Chronological Run-of-Show</h2>
                  <p className="text-xs text-slate-400">
                    {plan.schedule.length} scheduled blocks · Programmatically checked for time overlaps and range validity.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    exportScheduleToIcs(event, plan.schedule);
                    toast({ title: 'Calendar (.ics) file downloaded', variant: 'success' });
                  }}
                >
                  <Calendar className="w-4 h-4" />
                  <span>Export .ics</span>
                </Button>
              </div>
              <Timeline
                items={plan.schedule}
                warnings={plan.riskAnalysis.programmaticScheduleWarnings}
              />
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: BUDGET                                                   */}
          {/* =============================================================== */}
          {activeTab === 'budget' && plan && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Total Budget</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-white">
                    {formatCurrency(plan.workhorseOutput.totalBudget, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Allocated Amount</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#A78BFA]">
                    {formatCurrency(plan.workhorseOutput.totalAllocated, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Remaining Unallocated</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#22C55E]">
                    {formatCurrency(plan.workhorseOutput.remainingBudget, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Est. Cost / Guest</p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-white">
                    {formatCurrency(plan.workhorseOutput.estimatedCostPerGuest, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#11111B] border border-white/[0.08] p-5">
                  <p className="text-xs text-slate-400">Actual Recorded Spend</p>
                  <p
                    className={cn(
                      'mt-1.5 font-mono text-xl font-semibold tabular-nums',
                      totalActualSpent > event.totalBudget ? 'text-[#EF4444]' : 'text-[#22D3EE]',
                    )}
                  >
                    {formatCurrency(totalActualSpent, currency)}
                  </p>
                </div>
              </div>

              <BudgetChart breakdown={plan.budgetBreakdown} currency={currency} />

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="text-base font-semibold text-white">Category-Wise Allocation vs Actuals</h2>
                  <Button size="sm" onClick={openAddExpenseModal}>
                    <Plus className="w-4 h-4" />
                    <span>Record Actual Expense</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {plan.budgetBreakdown.map((cat) => (
                    <BudgetCard
                      key={cat.category}
                      item={cat}
                      actualSpent={actualByCategory.get(cat.category) ?? 0}
                      currency={currency}
                    />
                  ))}
                </div>
              </div>

              {/* Actual Expenses Ledger */}
              <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Recorded Actual Expenses</h3>
                    <p className="text-xs text-slate-400">
                      Track vendor deposits and invoices directly against Workhorse&apos;s category estimates.
                    </p>
                  </div>
                  {expenses.length > 0 && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        exportExpensesToCsv(event.eventName, expenses, currency);
                        toast({ title: 'Expenses CSV exported', variant: 'success' });
                      }}
                    >
                      <Download className="w-4 h-4" />
                      <span>Export CSV</span>
                    </Button>
                  )}
                </div>

                {expenses.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">
                    No actual expenses recorded yet. Click &ldquo;Record Actual Expense&rdquo; to track spending.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-slate-400">
                          <th className="py-2.5 pr-4 font-medium">Date</th>
                          <th className="py-2.5 pr-4 font-medium">Expense</th>
                          <th className="py-2.5 pr-4 font-medium">Category</th>
                          <th className="py-2.5 pr-4 font-medium">Vendor</th>
                          <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                          <th className="py-2.5 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {expenses.map((exp) => (
                          <tr key={exp.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 pr-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                              {formatDate(exp.date)}
                            </td>
                            <td className="py-3 pr-4 text-white font-medium">
                              <p>{exp.title}</p>
                              {exp.notes && <p className="text-[11px] text-slate-400 font-normal">{exp.notes}</p>}
                            </td>
                            <td className="py-3 pr-4 text-slate-300 whitespace-nowrap">{exp.category}</td>
                            <td className="py-3 pr-4 text-slate-400">{exp.vendor || '—'}</td>
                            <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums text-white whitespace-nowrap">
                              {formatCurrency(exp.amount, currency)}
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditExpenseModal(exp)}
                                  aria-label={`Edit expense ${exp.title}`}
                                  className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteExpense(exp)}
                                  aria-label={`Delete expense ${exp.title}`}
                                  className="p-1.5 rounded text-slate-400 hover:text-[#FCA5A5] hover:bg-[#EF4444]/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: CHECKLIST                                                */}
          {/* =============================================================== */}
          {activeTab === 'checklist' && (
            <Checklist
              tasks={checklist}
              defaultDueDate={event.eventDate}
              onToggle={handleToggleChecklist}
              onAdd={handleAddChecklist}
              onEdit={handleEditChecklist}
              onDelete={handleDeleteChecklist}
              onExportCsv={() => {
                exportChecklistToCsv(event.eventName, checklist);
                toast({ title: 'Checklist CSV exported', variant: 'success' });
              }}
            />
          )}

          {/* =============================================================== */}
          {/* TAB 5: RISK ANALYSIS                                            */}
          {/* =============================================================== */}
          {activeTab === 'risks' && plan && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className={cn('text-xs font-semibold inline-flex items-center gap-1.5', statusVisual.color)}>
                    <StatusIcon className="w-4 h-4" />
                    <span>{plan.validationStatus}</span>
                    <span className="text-slate-500 font-normal">
                      · {plan.reviewCount} Devil&apos;s Advocate review round{plan.reviewCount === 1 ? '' : 's'}
                    </span>
                  </p>
                  <h2 className="mt-2 text-lg font-semibold text-white">Independent Risk Audit Summary</h2>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{plan.riskAnalysis.summary}</p>
                </div>
                <Button size="sm" variant="secondary" loading={reviewing} onClick={handleStandaloneReview}>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Run Fresh Audit</span>
                </Button>
              </div>

              {/* Fixed vs Unresolved Issues */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6">
                  <h3 className="text-sm font-semibold text-[#22C55E]">
                    Issues Fixed During Self-Correction ({plan.riskAnalysis.fixedIssues.length})
                  </h3>
                  {plan.riskAnalysis.fixedIssues.length === 0 ? (
                    <p className="mt-2.5 text-xs text-slate-400">
                      No automatic revision changes were needed or recorded in this version.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-xs text-slate-300">
                      {plan.riskAnalysis.fixedIssues.map((issue, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6">
                  <h3 className="text-sm font-semibold text-[#F59E0B]">
                    Remaining Advisories & Unresolved Notes ({plan.riskAnalysis.unresolvedIssues.length})
                  </h3>
                  {plan.riskAnalysis.unresolvedIssues.length === 0 ? (
                    <p className="mt-2.5 text-xs text-slate-400">
                      Zero unresolved blocking issues remain in this blueprint.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-xs text-amber-200">
                      {plan.riskAnalysis.unresolvedIssues.map((issue, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Individual Risk Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {plan.riskAnalysis.risks.map((risk) => (
                  <RiskCard key={risk.id} risk={risk} />
                ))}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 6: AI ACTIVITY                                              */}
          {/* =============================================================== */}
          {activeTab === 'activity' && plan && (
            <div className="space-y-6">
              {/* Three Agent Outputs */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#A78BFA]">
                    <BrainCircuit className="w-4 h-4" />
                    <h3 className="text-sm font-semibold text-white">Mastermind Output</h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {plan.mastermindOutput.eventStrategy}
                  </p>
                  <div className="pt-3 border-t border-white/[0.06] space-y-2">
                    <p className="text-[11px] font-medium text-slate-400">Execution Phases</p>
                    {plan.mastermindOutput.taskBreakdown.map((phase) => (
                      <div key={phase.phase} className="text-xs">
                        <p className="font-medium text-slate-200">{phase.phase}</p>
                        <p className="text-slate-400">{phase.tasks.length} tasks · {phase.ownerRole}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#22D3EE]">
                    <Calculator className="w-4 h-4" />
                    <h3 className="text-sm font-semibold text-white">Workhorse Output</h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {plan.workhorseOutput.summary}
                  </p>
                  <div className="pt-3 border-t border-white/[0.06] space-y-2">
                    <p className="text-[11px] font-medium text-slate-400">Resource Requirements</p>
                    {plan.workhorseOutput.resourceRequirements.slice(0, 5).map((r, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-300 truncate">{r.item} ({r.quantity})</span>
                        <span className="font-mono tabular-nums text-white shrink-0">
                          {formatCurrency(r.estimatedCost, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {plan.riskAnalysis.programmaticBudgetNotes.length > 0 && (
                    <div className="pt-3 border-t border-white/[0.06]">
                      <p className="text-[11px] font-medium text-[#F59E0B]">Programmatic Math Checks</p>
                      <ul className="mt-1 space-y-1 text-xs text-amber-200">
                        {plan.riskAnalysis.programmaticBudgetNotes.map((note, i) => (
                          <li key={i}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#F59E0B]">
                    <ShieldAlert className="w-4 h-4" />
                    <h3 className="text-sm font-semibold text-white">Devil&apos;s Advocate Verdict</h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {plan.devilsAdvocateOutput.overallAssessment}
                  </p>
                  <div className="pt-3 border-t border-white/[0.06] space-y-1.5 text-xs">
                    <p className="text-slate-400">
                      Final Decision:{' '}
                      <span className={cn('font-semibold', statusVisual.color)}>
                        {plan.validationStatus}
                      </span>
                    </p>
                    <p className="text-slate-400">
                      Provider: <span className="text-slate-200">{plan.provider} ({plan.model})</span>
                    </p>
                    <p className="text-slate-400">
                      Generated: <span className="font-mono text-slate-200">{formatDateTime(plan.generatedAt)}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Revision History */}
              <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-4">
                <h3 className="text-sm font-semibold text-white">Self-Correction & Revision History</h3>
                {plan.revisionHistory.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Plan passed validation on the first round with no revision loop required.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.07]">
                    {plan.revisionHistory.map((rev) => (
                      <div key={rev.round} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-white">
                            Audit Round {rev.round}
                            {rev.mastermindRevised || rev.workhorseRevised
                              ? ` · Revised by ${[
                                  rev.mastermindRevised ? 'Mastermind' : null,
                                  rev.workhorseRevised ? 'Workhorse' : null,
                                ]
                                  .filter(Boolean)
                                  .join(' & ')}`
                              : ' · Verification Pass'}
                          </span>
                          <span className="font-mono text-slate-500">{formatDateTime(rev.timestamp)}</span>
                        </div>
                        <p className="text-xs text-slate-300">{rev.summary}</p>
                        {rev.triggeredByIssues.length > 0 && (
                          <p className="text-xs text-amber-200">
                            Triggered by: {rev.triggeredByIssues.join('; ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Version History */}
              {planHistory.length > 1 && (
                <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Saved Plan Versions</h3>
                  <div className="divide-y divide-white/[0.06] text-xs">
                    {planHistory.map((v) => (
                      <div key={v.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono text-white">
                          Version {v.version} · {v.validationStatus}
                        </span>
                        <span className="text-slate-400">
                          {v.reviewCount} review round{v.reviewCount === 1 ? '' : 's'} · {formatDateTime(v.generatedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Edit Event Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Event Details"
        description="Update event parameters. Afterward, click Regenerate Plan to align the agents with your changes."
      >
        <form onSubmit={handleSaveEventEdit} className="space-y-4">
          <Input
            label="Event Name"
            value={editForm.eventName}
            onChange={(e) => setEditForm((f) => ({ ...f, eventName: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Event Type"
              value={editForm.eventType}
              onChange={(e) => setEditForm((f) => ({ ...f, eventType: e.target.value as EventType }))}
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              label="Format"
              value={editForm.eventFormat}
              onChange={(e) => setEditForm((f) => ({ ...f, eventFormat: e.target.value as EventFormat }))}
            >
              {EVENT_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Date"
              type="date"
              value={editForm.eventDate}
              onChange={(e) => setEditForm((f) => ({ ...f, eventDate: e.target.value }))}
              required
            />
            <Input
              label="Start Time"
              type="time"
              value={editForm.startTime}
              onChange={(e) => setEditForm((f) => ({ ...f, startTime: e.target.value }))}
              required
            />
            <Input
              label="End Time"
              type="time"
              value={editForm.endTime}
              onChange={(e) => setEditForm((f) => ({ ...f, endTime: e.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Guests"
              type="number"
              min={1}
              value={editForm.guestCount}
              onChange={(e) => setEditForm((f) => ({ ...f, guestCount: e.target.value }))}
              required
            />
            <Input
              label={`Budget (${currency})`}
              type="number"
              min={1}
              value={editForm.totalBudget}
              onChange={(e) => setEditForm((f) => ({ ...f, totalBudget: e.target.value }))}
              required
            />
            <Select
              label="Flexibility"
              value={editForm.budgetFlexibility}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, budgetFlexibility: e.target.value as BudgetFlexibility }))
              }
            >
              {BUDGET_FLEXIBILITIES.map((flex) => (
                <option key={flex} value={flex}>
                  {flex}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Location"
            value={editForm.location}
            onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))}
            required
          />
          <Textarea
            label="Special Instructions"
            value={editForm.specialInstructions}
            onChange={(e) => setEditForm((f) => ({ ...f, specialInstructions: e.target.value }))}
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit}>
              Save Updates
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record / Edit Actual Expense Modal */}
      <Modal
        open={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        title={editingExpense ? 'Edit Actual Expense' : 'Record Actual Expense'}
        description="Compare real vendor invoices and deposits against Workhorse's budget breakdown."
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Budget Category"
              value={expenseForm.category}
              onChange={(e) =>
                setExpenseForm((f) => ({ ...f, category: e.target.value as BudgetCategory }))
              }
            >
              {BUDGET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
            <Input
              label={`Amount (${currency})`}
              type="number"
              min="0.01"
              step="any"
              placeholder="1500"
              value={expenseForm.amount}
              onChange={(e) => setExpenseForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
          </div>
          <Input
            label="Expense Title"
            placeholder="Venue security deposit"
            value={expenseForm.title}
            onChange={(e) => setExpenseForm((f) => ({ ...f, title: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Vendor (Optional)"
              placeholder="Grand Civic Hall LLC"
              value={expenseForm.vendor}
              onChange={(e) => setExpenseForm((f) => ({ ...f, vendor: e.target.value }))}
            />
            <Input
              label="Date"
              type="date"
              value={expenseForm.date}
              onChange={(e) => setExpenseForm((f) => ({ ...f, date: e.target.value }))}
              required
            />
          </div>
          <Textarea
            label="Notes (Optional)"
            placeholder="Invoice #402, 50% retainer..."
            value={expenseForm.notes}
            onChange={(e) => setExpenseForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setExpenseModalOpen(false);
                setEditingExpense(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingExpense}>
              {editingExpense ? 'Update Expense' : 'Save Expense'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Vendor & Sponsor Outreach Modal */}
      <Modal
        open={outreachModalOpen}
        onClose={() => setOutreachModalOpen(false)}
        title="Vendor & Sponsor Outreach"
        description="Ready-to-send outreach drafts synthesized from your Workhorse budget and event brief."
        maxWidth="max-w-2xl"
      >
        {plan && (
          <div className="space-y-6">
            {[
              {
                title: 'Sponsor Partnership Pitch',
                body: `Subject: Sponsorship Opportunity — ${event.eventName} (${formatDate(event.eventDate)})\n\nHi [Sponsor Name],\n\nWe are hosting ${event.eventName} (${event.eventType}) on ${formatDate(event.eventDate)} at ${event.location} for ${event.guestCount.toLocaleString()} attendees.\n\nOur event theme is "${event.preferences.theme}" and our operational plan has been stress-tested across schedule, budget (${formatCurrency(event.totalBudget, currency)}), and risk contingencies.\n\nWe would love to feature [Company Name] as a headline partner. Let us know if you're open to a 10-minute walkthrough of our sponsorship tiers.\n\nBest regards,\nEvent Organizing Team`,
              },
              {
                title: 'Venue & Catering RFP',
                body: `Subject: RFP Request — ${event.eventName} | ${event.guestCount.toLocaleString()} Guests\n\nHello [Vendor Name],\n\nWe are seeking proposals for ${event.eventName} (${event.eventFormat}) on ${formatDate(event.eventDate)} from ${event.startTime} to ${event.endTime} at ${event.location}.\n\n- Expected Guests: ${event.guestCount.toLocaleString()}\n- Catering Scope: ${event.preferences.foodRequirements || 'Standard full-day service'}\n- Staging / Decor: ${event.preferences.decorationPreferences || 'Modern event setup'}\n\nPlease share availability, itemized pricing, and deposit terms by [Date].`,
              },
            ].map((draft) => (
              <div key={draft.title} className="rounded-xl bg-[#07070A] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-white">{draft.title}</h3>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(draft.body);
                        toast({ title: `${draft.title} copied`, variant: 'success' });
                      } catch {
                        toast({ title: 'Could not copy to clipboard', variant: 'error' });
                      }
                    }}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </Button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-300 leading-relaxed">
                  {draft.body}
                </pre>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
