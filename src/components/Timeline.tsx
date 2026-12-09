import React from 'react';
import { AlertTriangle, Clock, User } from 'lucide-react';
import type { ScheduleItem } from '../../lib/types';
import { cn, formatDuration } from '../lib/utils';

interface TimelineProps {
  items: ScheduleItem[];
  warnings?: string[];
}

export function Timeline({ items, warnings = [] }: TimelineProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-10 text-center">
        <p className="text-sm text-slate-400">No schedule items have been generated yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {warnings.length > 0 && (
        <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/35 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F59E0B]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Schedule Consistency Warnings Detected ({warnings.length})</span>
          </div>
          <ul className="space-y-1 pl-6 text-xs text-amber-200 list-disc">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] divide-y divide-white/[0.07]">
        {items.map((item) => {
          const priorityColor =
            item.priority === 'Critical'
              ? 'text-[#FCA5A5]'
              : item.priority === 'High'
                ? 'text-[#F59E0B]'
                : item.priority === 'Medium'
                  ? 'text-[#A78BFA]'
                  : 'text-slate-400';

          return (
            <div
              key={item.id}
              className={cn(
                'p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start transition-colors',
                item.hasConflict ? 'bg-[#EF4444]/[0.07]' : 'hover:bg-white/[0.02]',
              )}
            >
              {/* Time Range Column */}
              <div className="md:col-span-3">
                <p className="font-mono text-sm font-semibold tabular-nums text-white">
                  {item.startTime} – {item.endTime}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>{formatDuration(item.durationMinutes)}</span>
                </p>
              </div>

              {/* Task Detail Column */}
              <div className="md:col-span-6 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h4 className="text-sm font-semibold text-white">{item.taskName}</h4>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className={cn('text-xs font-medium', priorityColor)}>
                    {item.priority} priority
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>

                {item.dependencies.length > 0 && (
                  <p className="text-[11px] text-slate-500">
                    Depends on: <span className="font-mono">{item.dependencies.join(', ')}</span>
                  </p>
                )}

                {item.hasConflict && item.conflictReason && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5]">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                    <span>Conflict: {item.conflictReason}</span>
                  </p>
                )}
              </div>

              {/* Owner & Status Column */}
              <div className="md:col-span-3 md:text-right space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{item.responsibleRole}</span>
                </p>
                <p className="text-xs text-slate-400">{item.status}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
