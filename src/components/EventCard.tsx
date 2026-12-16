import React from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock, Copy, Trash2 } from 'lucide-react';
import type { EnrichedEvent } from '../lib/api';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { ProgressBar } from './ui/Primitives';

interface EventCardProps {
  event: EnrichedEvent;
  onOpen: (eventId: string) => void;
  onDuplicate?: (eventId: string) => void;
  onDelete?: (eventId: string) => void;
}

export function EventCard({ event, onOpen, onDuplicate, onDelete }: EventCardProps) {
  const plan = event.latestPlanSummary;
  const currency = event.preferences.currency;
  const completed = event.checklistProgress.completed;
  const total = event.checklistProgress.total;

  const statusMeta = !plan
    ? { label: event.status === 'planning' ? 'In Orchestration' : 'Draft', color: 'text-slate-300', Icon: Clock }
    : plan.validationStatus === 'Approved'
      ? { label: 'Approved', color: 'text-[#22C55E]', Icon: CheckCircle2 }
      : plan.validationStatus === 'Approved with warnings'
        ? { label: 'Approved with warnings', color: 'text-[#F59E0B]', Icon: AlertTriangle }
        : { label: 'Needs attention', color: 'text-[#EF4444]', Icon: AlertTriangle };

  const StatusIcon = statusMeta.Icon;

  return (
    <div
      onClick={() => onOpen(event.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(event.id);
        }
      }}
      className="group rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 transition-all duration-150 hover:border-[#8B5CF6]/40 hover:bg-[#141422] cursor-pointer flex flex-col justify-between gap-5"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              <span>{event.eventType}</span>
              <span aria-hidden="true"> · </span>
              <span>{event.eventFormat}</span>
              {event.isDemo && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#A78BFA]">Sample Blueprint</span>
                </>
              )}
            </p>
            <h3 className="mt-1.5 text-lg font-semibold text-white truncate group-hover:text-[#A78BFA] transition-colors">
              {event.eventName}
            </h3>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors shrink-0 mt-1" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
          <span className="font-mono tabular-nums">{formatDate(event.eventDate)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {event.startTime}–{event.endTime}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{event.guestCount.toLocaleString()} guests</span>
        </div>

        <p className="mt-2 text-xs text-slate-400 truncate">{event.location}</p>
      </div>

      <div className="space-y-4 pt-4 border-t border-white/[0.07]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">Total Budget</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white">
              {formatCurrency(event.totalBudget, currency)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Validation</p>
            <p className={cn('mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium', statusMeta.color)}>
              <StatusIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMeta.label}</span>
            </p>
          </div>
        </div>

        {total > 0 && (
          <ProgressBar
            value={completed}
            max={total}
            color={completed === total ? 'green' : 'violet'}
            label={`Checklist (${completed}/${total})`}
            showValue
          />
        )}

        {(onDuplicate || onDelete) && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-500">
              {plan ? `v${plan.version} · ${plan.reviewCount} review round${plan.reviewCount === 1 ? '' : 's'}` : 'Not generated yet'}
            </span>
            <div className="flex items-center gap-1">
              {onDuplicate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate(event.id);
                  }}
                  aria-label={`Duplicate ${event.eventName}`}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors px-2 py-1 rounded-md hover:bg-white/[0.06] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate</span>
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(event.id);
                  }}
                  aria-label={`Delete ${event.eventName}`}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#FCA5A5] transition-colors px-2 py-1 rounded-md hover:bg-[#EF4444]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
