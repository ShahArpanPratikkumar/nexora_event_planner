import React from 'react';
import { motion } from 'motion/react';
import { BrainCircuit, Calculator, ShieldAlert } from 'lucide-react';
import type { AgentRoleKey } from '../../lib/types';
import { cn } from '../lib/utils';

interface AgentCardProps {
  role: AgentRoleKey;
  index: number;
}

const AGENT_CONFIG: Record<
  AgentRoleKey,
  {
    name: string;
    roleLabel: string;
    description: string;
    capabilities: string[];
    icon: React.ComponentType<{ className?: string }>;
    accentText: string;
    accentBg: string;
    accentBorder: string;
    barColor: string;
    signalBars: number[];
  }
> = {
  mastermind: {
    name: 'Mastermind',
    roleLabel: 'The Strategist',
    description:
      'Transforms event requirements into structured plans, chronological timelines, and clear operational priorities.',
    capabilities: [
      'Phased strategy & dependency mapping',
      'Conflict-free HH:MM run-of-show',
      'Role ownership & resource blueprint',
    ],
    icon: BrainCircuit,
    accentText: 'text-[#A78BFA]',
    accentBg: 'bg-[#8B5CF6]/15',
    accentBorder: 'hover:border-[#8B5CF6]/50',
    barColor: 'bg-[#8B5CF6]',
    signalBars: [45, 72, 90, 65, 85],
  },
  workhorse: {
    name: 'Workhorse',
    roleLabel: 'The Executor',
    description:
      'Turns strategies into mathematically verified budget allocations, vendor tasks, and actionable execution steps.',
    capabilities: [
      '9-category budget strictly within cap',
      'Per-guest cost & reserve modeling',
      'Due-dated operational checklists',
    ],
    icon: Calculator,
    accentText: 'text-[#22D3EE]',
    accentBg: 'bg-[#22D3EE]/15',
    accentBorder: 'hover:border-[#22D3EE]/50',
    barColor: 'bg-[#22D3EE]',
    signalBars: [60, 88, 76, 94, 70],
  },
  devilsAdvocate: {
    name: "Devil's Advocate",
    roleLabel: 'The Validator',
    description:
      'Challenges assumptions, detects schedule or budget conflicts, and validates the complete plan before sign-off.',
    capabilities: [
      'Severity-ranked risk intelligence',
      'Automated correction feedback loops',
      'Honest approval & warning verdicts',
    ],
    icon: ShieldAlert,
    accentText: 'text-[#F59E0B]',
    accentBg: 'bg-[#F59E0B]/15',
    accentBorder: 'hover:border-[#F59E0B]/50',
    barColor: 'bg-gradient-to-t from-[#EF4444] to-[#F59E0B]',
    signalBars: [80, 54, 92, 68, 86],
  },
};

export function AgentCard({ role, index }: AgentCardProps) {
  const cfg = AGENT_CONFIG[role];
  const Icon = cfg.icon;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'group relative rounded-2xl bg-[#101016] border border-white/[0.08] p-7 transition-all duration-200 hover:-translate-y-1 hover:bg-[#15151E] flex flex-col justify-between',
        cfg.accentBorder,
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center', cfg.accentBg)}>
            <Icon className={cn('w-5 h-5', cfg.accentText)} />
          </div>
          <span className="font-mono text-3xl font-bold tabular-nums text-white/[0.12] group-hover:text-white/[0.24] transition-colors">
            0{index + 1}
          </span>
        </div>

        <div className="mt-6">
          <p className={cn('text-xs font-semibold uppercase tracking-wider', cfg.accentText)}>
            {cfg.roleLabel}
          </p>
          <h3 className="mt-1.5 text-2xl font-bold text-white">{cfg.name}</h3>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">{cfg.description}</p>
        </div>

        {/* Mini animated telemetry visual */}
        <div className="mt-6 rounded-xl bg-[#07070A] border border-white/[0.06] p-3.5 flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] text-slate-500 uppercase">Intelligence Layer</p>
            <p className="mt-0.5 font-mono text-xs text-slate-200">
              {role === 'mastermind' ? 'STRATEGY_CORE' : role === 'workhorse' ? 'EXEC_ENGINE' : 'RISK_AUDIT'}
            </p>
          </div>
          <div className="flex items-end gap-1 h-7" aria-hidden="true">
            {cfg.signalBars.map((h, i) => (
              <span
                key={i}
                className={cn(
                  'w-1.5 rounded-sm transition-all duration-300 opacity-75 group-hover:opacity-100',
                  cfg.barColor,
                )}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>

      <ul className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 text-xs text-slate-300">
        {cfg.capabilities.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <span className={cn('mt-1.5 h-1.5 w-1.5 rounded-full shrink-0', cfg.barColor)} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </motion.article>
  );
}
