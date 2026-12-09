import React from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  Clock,
  Cpu,
  ShieldAlert,
} from 'lucide-react';
import type { AgentRoleKey } from '../../lib/types';
import { cn, formatDateTime } from '../lib/utils';

export interface ActivityFeedItem {
  id: string;
  agent: AgentRoleKey | 'orchestrator';
  title: string;
  detail: string;
  timestamp: string;
  level: 'info' | 'warning' | 'success' | 'error';
  eventId?: string;
}

interface ActivityFeedProps {
  items: ActivityFeedItem[];
  onSelectEvent?: (eventId: string) => void;
  emptyMessage?: string;
}

const AGENT_BADGE: Record<
  AgentRoleKey | 'orchestrator',
  { label: string; color: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  mastermind: { label: 'Mastermind', color: 'text-[#A78BFA]', Icon: BrainCircuit },
  workhorse: { label: 'Workhorse', color: 'text-[#22D3EE]', Icon: Calculator },
  devilsAdvocate: { label: "Devil's Advocate", color: 'text-[#F59E0B]', Icon: ShieldAlert },
  orchestrator: { label: 'Orchestrator', color: 'text-slate-300', Icon: Cpu },
};

export function ActivityFeed({
  items,
  onSelectEvent,
  emptyMessage = 'No AI activity recorded yet. Create an event to start orchestration.',
}: ActivityFeedProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-6 text-center text-xs text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[#101016] border border-white/[0.08] divide-y divide-white/[0.06]">
      {items.map((item) => {
        const meta = AGENT_BADGE[item.agent];
        const Icon = meta.Icon;
        const levelIcon =
          item.level === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
          ) : item.level === 'warning' || item.level === 'error' ? (
            <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
          ) : (
            <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          );

        return (
          <div
            key={item.id}
            onClick={() => {
              if (item.eventId && onSelectEvent) onSelectEvent(item.eventId);
            }}
            className={cn(
              'p-4 flex items-start gap-3.5 transition-colors',
              item.eventId && onSelectEvent && 'hover:bg-white/[0.03] cursor-pointer',
            )}
          >
            <div className="mt-0.5 w-8 h-8 rounded-lg bg-[#15151E] border border-white/[0.07] flex items-center justify-center shrink-0">
              <Icon className={cn('w-4 h-4', meta.color)} />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className={cn('text-xs font-semibold', meta.color)}>{meta.label}</span>
                <span className="font-mono text-[10px] text-slate-500 shrink-0">
                  {formatDateTime(item.timestamp)}
                </span>
              </div>
              <p className="text-xs font-medium text-white truncate">{item.title}</p>
              <p className="text-xs text-slate-400 leading-relaxed flex items-start gap-1.5">
                {levelIcon}
                <span>{item.detail}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
