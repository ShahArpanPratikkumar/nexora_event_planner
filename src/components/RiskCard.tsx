import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { RiskItem } from '../../lib/types';
import { cn } from '../lib/utils';

interface RiskCardProps {
  risk: RiskItem;
}

export function RiskCard({ risk }: RiskCardProps) {
  const severityStyle = {
    Critical: { color: 'text-[#EF4444]', border: 'border-[#EF4444]/40', Icon: AlertCircle },
    High: { color: 'text-[#F59E0B]', border: 'border-[#F59E0B]/35', Icon: AlertTriangle },
    Medium: { color: 'text-[#A78BFA]', border: 'border-white/[0.09]', Icon: Info },
    Low: { color: 'text-slate-400', border: 'border-white/[0.08]', Icon: Info },
  }[risk.severity];

  const Icon = risk.resolved ? CheckCircle2 : severityStyle.Icon;

  return (
    <article
      className={cn(
        'rounded-2xl bg-[#11111B] border p-6 space-y-4',
        risk.resolved ? 'border-[#22C55E]/30' : severityStyle.border,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400 flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 font-semibold',
                risk.resolved ? 'text-[#22C55E]' : severityStyle.color,
              )}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{risk.severity} Severity</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Owner:{' '}
              {risk.responsibleAgent === 'mastermind'
                ? 'Mastermind'
                : risk.responsibleAgent === 'workhorse'
                  ? 'Workhorse'
                  : 'Mastermind & Workhorse'}
            </span>
            {risk.resolved && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#22C55E] font-medium">Resolved</span>
              </>
            )}
          </p>
          <h4 className="mt-1.5 text-base font-semibold text-white">{risk.title}</h4>
        </div>
      </div>

      <p className="text-sm text-slate-300 leading-relaxed">{risk.description}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/[0.07] text-xs">
        <div>
          <p className="font-medium text-slate-400">Potential Impact</p>
          <p className="mt-1 text-slate-200 leading-relaxed">{risk.potentialImpact}</p>
        </div>
        <div>
          <p className="font-medium text-slate-400">Recommended Solution</p>
          <p className="mt-1 text-emerald-200 leading-relaxed">{risk.recommendedSolution}</p>
        </div>
      </div>

      {risk.resolutionNote && (
        <p className="pt-3 border-t border-white/[0.06] text-xs text-[#22C55E]">
          {risk.resolutionNote}
        </p>
      )}
    </article>
  );
}
