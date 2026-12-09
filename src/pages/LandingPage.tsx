import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Calculator,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { BudgetCategoryItem } from '../../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AgentCard } from '../components/AgentCard';
import { AgentVisualization } from '../components/AgentVisualization';
import { BudgetChart } from '../components/BudgetChart';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { Button, Modal } from '../components/ui/Primitives';
import { CanvasText } from '../components/ui/CanvasText';
import ColourfulText from '../components/ui/colourful-text';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const PROCESS_STAGES = [
  {
    step: '01',
    title: 'Define Your Vision',
    detail: 'Capture format, date window, guest count, budget cap, and priorities in a guided 5-step intake.',
    accent: 'text-slate-200',
    dot: 'bg-white',
  },
  {
    step: '02',
    title: 'Mastermind Creates the Strategy',
    detail: 'Structures phases, dependencies, role ownership, and a conflict-free HH:MM timeline.',
    accent: 'text-[#A78BFA]',
    dot: 'bg-[#8B5CF6]',
  },
  {
    step: '03',
    title: 'Workhorse Builds the Execution Plan',
    detail: 'Models 9 budget categories strictly under cap and generates a due-dated operations checklist.',
    accent: 'text-[#22D3EE]',
    dot: 'bg-[#22D3EE]',
  },
  {
    step: '04',
    title: "Devil's Advocate Challenges It",
    detail: 'Audits schedule overlaps, cash reserves, and venue risks—routing issues back for revision.',
    accent: 'text-[#F59E0B]',
    dot: 'bg-[#F59E0B]',
  },
  {
    step: '05',
    title: 'Your Validated Event Plan',
    detail: 'Explore your interactive Command Center with live budget charts, checklist, risk report, and PDF export.',
    accent: 'text-[#22C55E]',
    dot: 'bg-[#22C55E]',
  },
];

const PREVIEW_SCENARIOS = [
  {
    id: 'summit',
    label: 'Tech Summit ($50k)',
    slug: 'events / apex-ai-summit-2026',
    mastermindNote: '12 timeline slots verified',
    workhorseNote: '$50,000 cap · 0 overruns',
    advocateNote: '10% emergency reserve confirmed',
    riskSummary:
      "Devil's Advocate flagged keynote changeover buffer and added a 15-minute tech transition + backup stream encoder.",
    schedule: [
      { time: '08:00–09:00', task: 'AV Soundcheck & Badge Desk', role: 'Ops Lead' },
      { time: '09:30–10:30', task: 'Opening Keynote & Live Demo', role: 'Stage Dir.' },
      { time: '12:30–13:30', task: 'Executive Catering Service', role: 'Hospitality' },
    ],
    budget: [
      { category: 'Venue', allocatedAmount: 14000, estimatedAmount: 13600, percentage: 28, notes: 'Main hall & breakout rooms' },
      { category: 'Food & Catering', allocatedAmount: 12500, estimatedAmount: 12200, percentage: 25, notes: 'Full-day culinary service' },
      { category: 'Equipment', allocatedAmount: 8500, estimatedAmount: 8100, percentage: 17, notes: 'LED wall, audio & streaming' },
      { category: 'Marketing', allocatedAmount: 5500, estimatedAmount: 5200, percentage: 11, notes: 'Signage & digital outreach' },
      { category: 'Emergency Reserve', allocatedAmount: 5000, estimatedAmount: 0, percentage: 10, notes: 'Protected contingency buffer' },
      { category: 'Entertainment', allocatedAmount: 4500, estimatedAmount: 4300, percentage: 9, notes: 'Keynote & acoustic reception' },
    ] as BudgetCategoryItem[],
  },
  {
    id: 'hackathon',
    label: 'AI Hackathon ($25k)',
    slug: 'events / neurobuild-24h-hackathon',
    mastermindNote: '24h sprint phases mapped',
    workhorseNote: '$25,000 cap · 300 builders',
    advocateNote: 'Wi-Fi failover & overnight security',
    riskSummary:
      "Devil's Advocate detected 300-device Wi-Fi saturation risk and allocated dedicated dual-WAN mesh + 24h power drops.",
    schedule: [
      { time: '10:00–11:30', task: 'Check-in, Swag & Team Formation', role: 'Community' },
      { time: '18:00–20:00', task: 'Mentor Office Hours & Dinner', role: 'Tech Lead' },
      { time: '09:00–11:00', task: 'Live Demo Day & Jury Scoring', role: 'Stage Dir.' },
    ],
    budget: [
      { category: 'Food & Catering', allocatedAmount: 8500, estimatedAmount: 8200, percentage: 34, notes: '24h espresso, meals & snacks' },
      { category: 'Venue', allocatedAmount: 6500, estimatedAmount: 6500, percentage: 26, notes: '24-hour industrial loft access' },
      { category: 'Equipment', allocatedAmount: 4500, estimatedAmount: 4200, percentage: 18, notes: 'Dual-WAN Wi-Fi & power strips' },
      { category: 'Emergency Reserve', allocatedAmount: 2500, estimatedAmount: 0, percentage: 10, notes: 'Contingency & hardware spares' },
      { category: 'Marketing', allocatedAmount: 2000, estimatedAmount: 1900, percentage: 8, notes: 'Swag kits & lanyards' },
      { category: 'Entertainment', allocatedAmount: 1000, estimatedAmount: 900, percentage: 4, notes: 'Midnight synth & awards' },
    ] as BudgetCategoryItem[],
  },
  {
    id: 'gala',
    label: 'Executive Gala ($80k)',
    slug: 'events / meridian-founders-gala',
    mastermindNote: 'VIP arrival & staging locked',
    workhorseNote: '$80,000 cap · 200 VIPs',
    advocateNote: 'Weather canopy & acoustic check',
    riskSummary:
      "Devil's Advocate flagged outdoor terrace wind exposure and enforced a clear-span glass marquee contingency.",
    schedule: [
      { time: '18:00–19:00', task: 'Red Carpet & Champagne Reception', role: 'VIP Host' },
      { time: '19:30–21:00', task: 'Plated Gala Dinner & Keynotes', role: 'Culinary' },
      { time: '21:15–23:00', task: 'Live Quartet & Executive Lounge', role: 'Production' },
    ],
    budget: [
      { category: 'Venue', allocatedAmount: 24000, estimatedAmount: 23500, percentage: 30, notes: 'Glass conservatory & terrace' },
      { category: 'Food & Catering', allocatedAmount: 24000, estimatedAmount: 23200, percentage: 30, notes: '4-course plated dinner & bar' },
      { category: 'Decoration', allocatedAmount: 12000, estimatedAmount: 11500, percentage: 15, notes: 'Architectural uplighting & florals' },
      { category: 'Entertainment', allocatedAmount: 8000, estimatedAmount: 7800, percentage: 10, notes: 'String quartet & stage audio' },
      { category: 'Emergency Reserve', allocatedAmount: 8000, estimatedAmount: 0, percentage: 10, notes: 'Weather marquee backup' },
      { category: 'Transportation', allocatedAmount: 4000, estimatedAmount: 3800, percentage: 5, notes: 'Valet & VIP shuttle' },
    ] as BudgetCategoryItem[],
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, enterDemoMode } = useAuth();
  const { toast } = useToast();
  const [demoLoading, setDemoLoading] = useState(false);
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const activeScenario = PREVIEW_SCENARIOS[activeScenarioIdx];

  useEffect(() => {
    if (user) return;
    try {
      const seen = localStorage.getItem('nexora_first_visit_done');
      if (!seen) {
        setWelcomeOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const dismissWelcome = () => {
    setWelcomeOpen(false);
    try {
      localStorage.setItem('nexora_first_visit_done', '1');
    } catch {
      // ignore
    }
  };

  const handleDemo = async () => {
    setDemoLoading(true);
    try {
      const { demoNotice } = await enterDemoMode();
      toast({
        title: 'Demo Workspace Ready',
        description: demoNotice,
        variant: 'info',
      });
      onNavigate('/dashboard');
    } catch (err) {
      toast({
        title: 'Unable to open demo workspace',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070A] text-[#F4F4F8]">
      <Navbar onNavigate={onNavigate} />

      <main>
        {/* B. CINEMATIC HERO */}
        <section className="relative overflow-hidden border-b border-white/[0.08] pt-24 pb-16 lg:pt-28 lg:pb-24 min-h-screen flex flex-col justify-center">
          <div aria-hidden="true" className="absolute inset-0 bg-grid-subtle opacity-45 pointer-events-none" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/3 -translate-x-1/2 h-[460px] w-[760px] rounded-full bg-[#8B5CF6]/12 blur-[140px]"
          />

          <div className="relative mx-auto max-w-7xl px-6 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Editorial Typography Column */}
              <div className="lg:col-span-6 space-y-7">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#101016] border border-white/[0.09] px-3.5 py-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-slate-300">
                    Introducing the next generation of event intelligence
                  </span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.06 }}
                  className="font-display text-4xl sm:text-5xl lg:text-[4rem] font-bold tracking-tight text-white leading-[1.04]"
                >
                  <span className="block">Every Event.</span>
                  <CanvasText
                    text="Perfectly Orchestrated."
                    backgroundClassName="bg-[#07070A]"
                    className="mt-1"
                  />
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.14 }}
                  className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl"
                >
                  Three specialized AI minds work together to transform your event vision into an
                  intelligent, actionable and risk-validated plan.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.2 }}
                  className="flex flex-wrap items-center gap-3.5"
                >
                  <Button
                    size="lg"
                    onClick={() => onNavigate(user ? '/create-event' : '/register')}
                  >
                    <span>Create Your Event</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={() => {
                      document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Explore The Agents
                  </Button>
                </motion.div>

                {/* Subtle product architecture indicators (no invented customer counts) */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.28 }}
                  className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400"
                >
                  <button
                    type="button"
                    disabled={demoLoading}
                    onClick={handleDemo}
                    className="text-slate-200 underline decoration-[#8B5CF6]/70 underline-offset-4 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {demoLoading ? 'Opening Demo Workspace...' : 'Explore Live Demo Workspace'}
                  </button>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>3 Autonomous Specialists</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>Bounded Self-Correction</span>
                </motion.div>
              </div>

              {/* Right Interactive AI Orchestration Visual */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.12 }}
                className="lg:col-span-6"
              >
                <AgentVisualization />
              </motion.div>
            </div>
          </div>
        </section>

        {/* C. AGENT INTRODUCTION */}
        <section id="about" className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#A78BFA]">
              The Agent Trio
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              Three Intelligence Layers. One Unified Vision.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              Single-prompt chatbots hallucinate timelines and overlook budget constraints.
              THE AGENT TRIO separates strategy, financial execution, and adversarial critique into
              three independent intelligence layers.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <AgentCard role="mastermind" index={0} />
            <AgentCard role="workhorse" index={1} />
            <AgentCard role="devilsAdvocate" index={2} />
          </div>
        </section>

        {/* D. HOW IT WORKS */}
        <section id="how-it-works" className="border-y border-white/[0.08] bg-[#101016]">
          <div className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[#22D3EE]">
                How It Works
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Connected intelligence from intake to validated blueprint
              </h2>
            </div>

            <div className="relative mt-14">
              {/* Connecting horizontal rail on desktop */}
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-7 left-6 right-6 h-px bg-gradient-to-r from-white/15 via-[#8B5CF6]/45 to-[#22C55E]/45"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                {PROCESS_STAGES.map((stage, idx) => (
                  <motion.div
                    key={stage.step}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.08 }}
                    className="relative rounded-2xl bg-[#15151E] border border-white/[0.08] p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono text-xs font-semibold tabular-nums ${stage.accent}`}>
                          {stage.step}
                        </span>
                        <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-white leading-snug">
                        {stage.title}
                      </h3>
                      <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">{stage.detail}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* E. PRODUCT CAPABILITIES */}
        <section id="features" className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#A78BFA]">
              Product Capabilities
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Precision tooling for complex event operations
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: CalendarClock,
                color: 'text-[#A78BFA]',
                title: 'Intelligent Event Scheduling',
                desc: 'Chronological HH:MM timelines with dependency mapping, owner roles, and programmatic overlap detection.',
                meta: '09:00 → 17:00 · 0 Conflicts',
              },
              {
                icon: Wallet,
                color: 'text-[#22D3EE]',
                title: 'Adaptive Budget Allocation',
                desc: 'Backend-validated 9-category allocation math that respects your ceiling and tracks actual vendor expenses.',
                meta: '9 Categories · Hard Cap Enforced',
              },
              {
                icon: CheckSquare,
                color: 'text-[#22C55E]',
                title: 'Automated Task Management',
                desc: 'Due-dated operational checklists generated from your strategy, ready to filter, edit, and complete.',
                meta: 'Priority Ranked · Role Assigned',
              },
              {
                icon: ShieldAlert,
                color: 'text-[#F59E0B]',
                title: 'Risk Intelligence',
                desc: 'Adversarial critique surfaces weather, AV, staffing, and reserve blind spots with concrete mitigations.',
                meta: 'Critical / Medium / Low Audit',
              },
              {
                icon: RefreshCcw,
                color: 'text-[#A78BFA]',
                title: 'Self-Correcting AI Workflow',
                desc: 'When validation flags an issue, targeted correction instructions route back to Mastermind or Workhorse.',
                meta: 'Bounded 2-Round Revision Loop',
              },
              {
                icon: BarChart3,
                color: 'text-[#22D3EE]',
                title: 'Event Analytics',
                desc: 'Per-guest cost metrics, category share visualizations, readiness progress, and full PDF blueprint export.',
                meta: 'Real-Time Command Telemetry',
              },
            ].map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <motion.div
                  key={cap.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="rounded-2xl bg-[#101016] border border-white/[0.08] p-6 hover:border-white/[0.16] hover:bg-[#15151E] transition-all flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-[#15151E] border border-white/[0.08] flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${cap.color}`} />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-white">{cap.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                  <p className="pt-4 border-t border-white/[0.06] font-mono text-[11px] text-slate-400">
                    {cap.meta}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* F. PRODUCT PREVIEW */}
        <section id="product" className="border-y border-white/[0.08] bg-[#101016]">
          <div className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="font-mono text-xs uppercase tracking-wider text-[#22D3EE]">
                  Product Preview
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Inside the Event Intelligence Command Center
                </h2>
                <p className="mt-3 text-sm text-slate-300">
                  Every generated plan opens into an interactive workspace with live agent status,
                  budget charts, timeline validation, and risk intelligence.
                </p>
              </div>
              <Button variant="secondary" onClick={handleDemo} loading={demoLoading}>
                Open Interactive Demo
              </Button>
            </div>

            {/* Interactive Scenario Switcher */}
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mr-2">
                Live Preview Blueprint:
              </span>
              {PREVIEW_SCENARIOS.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScenarioIdx(idx)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-all cursor-pointer border ${
                    activeScenarioIdx === idx
                      ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/60 text-white'
                      : 'bg-[#07070A] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            {/* Realistic Dashboard Frame */}
            <div className="mt-4 rounded-2xl bg-[#07070A] border border-white/[0.1] p-5 sm:p-7 shadow-2xl shadow-black/70 space-y-6">
              {/* Top Window Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {activeScenario.slug}
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#22C55E]/12 border border-[#22C55E]/30 px-3 py-1 text-xs font-medium text-[#22C55E]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Validated · Approved</span>
                </div>
              </div>

              {/* Three Agent Status Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { name: 'Mastermind', status: 'Completed', note: activeScenario.mastermindNote, icon: BrainCircuit, color: 'text-[#A78BFA]' },
                  { name: 'Workhorse', status: 'Completed', note: activeScenario.workhorseNote, icon: Calculator, color: 'text-[#22D3EE]' },
                  { name: "Devil's Advocate", status: 'Approved', note: activeScenario.advocateNote, icon: ShieldAlert, color: 'text-[#22C55E]' },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <div key={a.name} className="rounded-xl bg-[#101016] border border-white/[0.07] p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${a.color} shrink-0`} />
                        <div>
                          <p className="text-xs font-semibold text-white">{a.name}</p>
                          <p className="text-[11px] text-slate-400">{a.note}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[#22C55E]">{a.status}</span>
                    </div>
                  );
                })}
              </div>

              {/* Real Reusable BudgetChart + Timeline/Risk Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7">
                  <BudgetChart breakdown={activeScenario.budget} currency="USD" />
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                  {/* Mini Timeline */}
                  <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-[#A78BFA]" />
                        Run-of-Show Snapshot
                      </span>
                      <span className="font-mono text-slate-400">HH:MM</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      {activeScenario.schedule.map((slot) => (
                        <div key={slot.time} className="flex items-center justify-between gap-3 py-1.5 border-b border-white/[0.05] last:border-0">
                          <span className="font-mono text-slate-400 tabular-nums">{slot.time}</span>
                          <span className="text-slate-200 truncate flex-1">{slot.task}</span>
                          <span className="text-slate-500 shrink-0">{slot.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mini Risk Report */}
                  <div className="rounded-2xl bg-[#101016] border border-[#F59E0B]/30 p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F59E0B] flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Risk Intelligence Audit
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">MITIGATED</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeScenario.riskSummary}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* G. FINAL CTA */}
        <section className="mx-auto max-w-7xl px-6 py-24 lg:py-32">
          <div className="relative overflow-hidden rounded-3xl bg-[#101016] border border-white/[0.1] px-8 py-16 sm:px-14 sm:py-20 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[540px] rounded-full bg-[#8B5CF6]/15 blur-[110px]"
            />
            <div className="relative max-w-2xl mx-auto space-y-6">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                Your Vision Deserves a <ColourfulText text="Better Plan." />
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Let three intelligent agents take your next event from idea to execution.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
                <Button
                  size="lg"
                  onClick={() => onNavigate(user ? '/create-event' : '/register')}
                >
                  <span>Start Planning Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={handleDemo}
                  loading={demoLoading}
                >
                  Try Demo Workspace
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />

      {/* First-Time Visitor Demo Onboarding Modal */}
      <Modal
        open={welcomeOpen}
        onClose={dismissWelcome}
        title="Welcome to NEXORA"
        description="First-time visitor preview — explore how three specialized AI agents plan and risk-check events."
        maxWidth="max-w-lg"
      >
        <div className="space-y-5 text-xs">
          <div className="rounded-xl bg-[#07070A] border border-white/[0.08] p-4 space-y-2.5">
            <p className="font-semibold text-white">What you can do in Limited Demo Mode:</p>
            <ul className="space-y-1.5 text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                <span>Inspect sample event blueprints, budget charts & risk audits</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                <span>Explore the 3-agent topology & Command Center UI</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span>Creating new events, running live Gemini AI & PDF export require Sign In</span>
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              variant="secondary"
              loading={demoLoading}
              onClick={async () => {
                dismissWelcome();
                await handleDemo();
              }}
            >
              Try Limited Demo
            </Button>
            <Button
              onClick={() => {
                dismissWelcome();
                onNavigate('/login');
              }}
            >
              Sign In / Create Account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
