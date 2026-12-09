import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { AgentRoleKey, AgentStatusType, OrchestrationJobState } from '../../lib/types';
import { cn } from '../lib/utils';
import { ProgressBar } from './ui/Primitives';

interface AgentStatusProps {
  job: OrchestrationJobState;
}

const ROLE_META: Record<
  AgentRoleKey,
  {
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    activeBorder: string;
    ringBg: string;
    barColor: 'violet' | 'cyan' | 'amber';
  }
> = {
  mastermind: {
    icon: BrainCircuit,
    accent: 'text-[#A78BFA]',
    activeBorder: 'border-[#8B5CF6]/75 shadow-[0_0_24px_rgba(139,92,246,0.14)]',
    ringBg: 'bg-[#8B5CF6]/15',
    barColor: 'violet',
  },
  workhorse: {
    icon: Calculator,
    accent: 'text-[#22D3EE]',
    activeBorder: 'border-[#22D3EE]/75 shadow-[0_0_24px_rgba(34,211,238,0.14)]',
    ringBg: 'bg-[#22D3EE]/15',
    barColor: 'cyan',
  },
  devilsAdvocate: {
    icon: ShieldAlert,
    accent: 'text-[#F59E0B]',
    activeBorder: 'border-[#F59E0B]/75 shadow-[0_0_24px_rgba(245,158,11,0.14)]',
    ringBg: 'bg-[#F59E0B]/15',
    barColor: 'amber',
  },
};

function renderStatusLabel(status: AgentStatusType) {
  switch (status) {
    case 'Waiting':
      return { text: 'Idle', color: 'text-slate-400', Icon: Clock, spinning: false, pct: 0 };
    case 'Analyzing':
      return { text: 'Analyzing', color: 'text-[#A78BFA]', Icon: Loader2, spinning: true, pct: 38 };
    case 'Working':
      return { text: 'Executing', color: 'text-[#22D3EE]', Icon: Loader2, spinning: true, pct: 68 };
    case 'Reviewing':
      return { text: 'Reviewing', color: 'text-[#F59E0B]', Icon: Loader2, spinning: true, pct: 75 };
    case 'Fixing':
      return { text: 'Correcting', color: 'text-[#F59E0B]', Icon: RefreshCcw, spinning: true, pct: 85 };
    case 'Completed':
      return { text: 'Completed', color: 'text-[#22C55E]', Icon: CheckCircle2, spinning: false, pct: 100 };
    case 'Failed':
      return { text: 'Failed', color: 'text-[#EF4444]', Icon: AlertCircle, spinning: false, pct: 100 };
  }
}

export function AgentStatus({ job }: AgentStatusProps) {
  const orderedRoles: AgentRoleKey[] = ['mastermind', 'workhorse', 'devilsAdvocate'];
  const correctionActive = job.round > 1 || job.reviewFeedback.length > 0;
  const finalReady = job.status === 'completed';

  const pipelineStages = [
    {
      label: 'MASTERMIND',
      active: job.activeAgent === 'mastermind',
      done: job.agents.mastermind.status === 'Completed',
      color: 'text-[#A78BFA]',
    },
    {
      label: 'WORKHORSE',
      active: job.activeAgent === 'workhorse',
      done: job.agents.workhorse.status === 'Completed',
      color: 'text-[#22D3EE]',
    },
    {
      label: "DEVIL'S ADVOCATE",
      active: job.activeAgent === 'devilsAdvocate',
      done: job.agents.devilsAdvocate.status === 'Completed',
      color: 'text-[#F59E0B]',
    },
    {
      label: 'CORRECTION LOOP',
      active: job.status === 'running' && correctionActive,
      done: finalReady && correctionActive,
      color: 'text-[#F59E0B]',
    },
    {
      label: 'FINAL EVENT PLAN',
      active: false,
      done: finalReady,
      color: 'text-[#22C55E]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Connected Workflow Pipeline */}
      <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Review Round <span className="font-mono tabular-nums text-white">{job.round}</span> of{' '}
              <span className="font-mono tabular-nums text-white">{job.maxRounds}</span>
              <span aria-hidden="true"> · </span>
              <span
                className={cn(
                  'font-medium',
                  job.status === 'running' && 'text-[#A78BFA]',
                  job.status === 'completed' && 'text-[#22C55E]',
                  job.status === 'failed' && 'text-[#EF4444]',
                )}
              >
                {job.status === 'running'
                  ? 'Live Backend Orchestration'
                  : job.status === 'completed'
                    ? `Completed (${job.validationStatus || 'Saved'})`
                    : 'Execution Failed'}
              </span>
            </p>
            <p className="mt-1 text-sm font-medium text-white">{job.correctionStatus}</p>
          </div>
        </div>

        {/* 5-Node Connected Pipeline Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.07]">
          {pipelineStages.map((stage, idx) => (
            <React.Fragment key={stage.label}>
              <div
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-all',
                  stage.active
                    ? 'bg-[#15151E] border-[#8B5CF6]/70 text-white'
                    : stage.done
                      ? 'bg-[#22C55E]/10 border-[#22C55E]/35 text-[#22C55E]'
                      : 'bg-[#07070A] border-white/[0.07] text-slate-500',
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    stage.active
                      ? 'bg-[#A78BFA] animate-ping'
                      : stage.done
                        ? 'bg-[#22C55E]'
                        : 'bg-slate-600',
                  )}
                />
                <span className={stage.active ? stage.color : undefined}>{stage.label}</span>
              </div>
              {idx < pipelineStages.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-slate-600 shrink-0 hidden sm:block" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Three Animated Agent Nodes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {orderedRoles.map((role) => {
          const node = job.agents[role];
          const meta = ROLE_META[role];
          const Icon = meta.icon;
          const statusInfo = renderStatusLabel(node.status);
          const StatusIcon = statusInfo.Icon;
          const isActive = job.activeAgent === role && job.status === 'running';

          return (
            <motion.div
              key={role}
              layout
              animate={{ opacity: 1, y: isActive ? -3 : 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'rounded-2xl bg-[#101016] border p-6 flex flex-col justify-between gap-5 transition-all',
                isActive ? meta.activeBorder : 'border-white/[0.08]',
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', meta.ringBg)}>
                      <Icon className={cn('w-5 h-5', meta.accent)} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-white">{node.name}</h3>
                      <p className="text-xs text-slate-400">{node.subtitle}</p>
                    </div>
                  </div>
                  <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium shrink-0', statusInfo.color)}>
                    <StatusIcon className={cn('w-3.5 h-3.5', statusInfo.spinning && 'animate-spin')} />
                    <span>{statusInfo.text}</span>
                  </span>
                </div>

                <div className="mt-4">
                  <ProgressBar
                    value={statusInfo.pct}
                    max={100}
                    color={node.status === 'Completed' ? 'green' : node.status === 'Failed' ? 'red' : meta.barColor}
                    showValue
                  />
                </div>

                <div className="mt-4 pt-4 border-t border-white/[0.07]">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Current Activity
                  </p>
                  <p className="mt-1 text-sm text-slate-100 leading-relaxed">{node.currentTask}</p>
                </div>

                {node.outputSummary && (
                  <div className="mt-4 pt-4 border-t border-white/[0.07]">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                      Output Preview
                    </p>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed line-clamp-4">
                      {node.outputSummary}
                    </p>
                  </div>
                )}
              </div>

              {node.completedTasks.length > 0 && (
                <div className="pt-4 border-t border-white/[0.07] space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Completed Steps
                  </p>
                  <ul className="space-y-1.5">
                    {node.completedTasks.map((task) => (
                      <li key={task} className="flex items-start gap-2 text-xs text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Validation Feedback & Live Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl bg-[#101016] border border-white/[0.08] p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Validation & Correction Loop
            </h3>
            {correctionActive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F59E0B]">
                <RefreshCcw className="w-3 h-3" />
                Revision Triggered
              </span>
            )}
          </div>

          {job.reviewFeedback.length === 0 ? (
            <p className="text-xs text-slate-400 leading-relaxed">
              {job.status === 'running'
                ? 'Awaiting Devil’s Advocate audit findings. Any detected conflicts will automatically route back to Mastermind or Workhorse.'
                : 'No unresolved blocking issues reported in final validation.'}
            </p>
          ) : (
            <ul className="space-y-2.5">
              {job.reviewFeedback.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {finalReady && (
            <div className="pt-3 border-t border-white/[0.07] flex items-center gap-2 text-xs text-[#22C55E]">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Final event plan persisted and ready to inspect.</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[#101016] border border-white/[0.08] p-6">
          <h3 className="text-sm font-semibold text-white">Live Agent Activity Timeline</h3>
          <div className="mt-3 max-h-64 overflow-y-auto space-y-2 pr-1">
            {job.logs.map((entry, idx) => (
              <div
                key={`${entry.timestamp}-${idx}`}
                className="flex items-start gap-3 text-xs py-2 border-b border-white/[0.05] last:border-0"
              >
                <span className="font-mono text-[11px] tabular-nums text-slate-500 shrink-0">
                  {new Date(entry.timestamp).toLocaleTimeString('en-US', {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
                <span
                  className={cn(
                    'font-medium capitalize shrink-0 w-28',
                    entry.agent === 'mastermind' && 'text-[#A78BFA]',
                    entry.agent === 'workhorse' && 'text-[#22D3EE]',
                    entry.agent === 'devilsAdvocate' && 'text-[#F59E0B]',
                    entry.agent === 'orchestrator' && 'text-slate-300',
                  )}
                >
                  {entry.agent === 'devilsAdvocate' ? "Devil's Adv." : entry.agent}
                </span>
                <span
                  className={cn(
                    'flex-1 leading-relaxed',
                    entry.level === 'error' && 'text-[#FCA5A5]',
                    entry.level === 'warning' && 'text-amber-200',
                    entry.level === 'success' && 'text-emerald-200',
                    entry.level === 'info' && 'text-slate-300',
                  )}
                >
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
