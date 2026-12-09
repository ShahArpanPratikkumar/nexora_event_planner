import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { BudgetCategoryItem, CurrencyCode } from '../../lib/types';
import { cn, formatCurrency } from '../lib/utils';
import { ProgressBar } from './ui/Primitives';

interface BudgetCardProps {
  item: BudgetCategoryItem;
  actualSpent: number;
  currency: CurrencyCode;
}

export function BudgetCard({ item, actualSpent, currency }: BudgetCardProps) {
  const isOverCategory = actualSpent > item.allocatedAmount && item.allocatedAmount > 0;
  const remaining = item.allocatedAmount - actualSpent;

  return (
    <div
      className={cn(
        'rounded-xl bg-[#11111B] border p-5 flex flex-col justify-between gap-4',
        isOverCategory ? 'border-[#EF4444]/45' : 'border-white/[0.08]',
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-white">{item.category}</h4>
          <span className="font-mono text-xs tabular-nums text-slate-400">
            {item.percentage.toFixed(1)}%
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{item.notes}</p>
      </div>

      <div className="space-y-3 pt-3 border-t border-white/[0.06]">
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <p className="text-slate-500">Allocated</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-white">
              {formatCurrency(item.allocatedAmount, currency)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Estimated</p>
            <p className="mt-0.5 font-mono tabular-nums text-slate-300">
              {formatCurrency(item.estimatedAmount, currency)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Actual</p>
            <p
              className={cn(
                'mt-0.5 font-mono font-semibold tabular-nums',
                isOverCategory ? 'text-[#FCA5A5]' : 'text-[#22D3EE]',
              )}
            >
              {formatCurrency(actualSpent, currency)}
            </p>
          </div>
        </div>

        <ProgressBar
          value={actualSpent}
          max={Math.max(item.allocatedAmount, 1)}
          color={isOverCategory ? 'red' : actualSpent > 0 ? 'cyan' : 'violet'}
        />

        <div className="flex items-center justify-between text-[11px]">
          {isOverCategory ? (
            <span className="inline-flex items-center gap-1 text-[#FCA5A5]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444]" />
              <span>Over by {formatCurrency(Math.abs(remaining), currency)}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono tabular-nums">
              {formatCurrency(Math.max(0, remaining), currency)} remaining
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
