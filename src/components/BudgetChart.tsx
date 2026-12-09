import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { BudgetCategoryItem, CurrencyCode } from '../../lib/types';
import { formatCurrency } from '../lib/utils';

interface BudgetChartProps {
  breakdown: BudgetCategoryItem[];
  currency: CurrencyCode;
}

const SLICE_COLORS = [
  '#8B5CF6',
  '#22D3EE',
  '#A78BFA',
  '#22C55E',
  '#F59E0B',
  '#38BDF8',
  '#F472B6',
  '#94A3B8',
  '#6366F1',
];

export function BudgetChart({ breakdown, currency }: BudgetChartProps) {
  const chartData = breakdown
    .filter((item) => item.allocatedAmount > 0)
    .map((item, idx) => ({
      name: item.category,
      value: item.allocatedAmount,
      percentage: item.percentage,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    }));

  if (chartData.length === 0) {
    return (
      <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-8 text-center text-sm text-slate-400">
        No budget allocation chart data available.
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[#11111B] border border-white/[0.08] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-6 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={64}
              outerRadius={104}
              paddingAngle={2}
              stroke="#11111B"
              strokeWidth={2}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: unknown) => [formatCurrency(Number(value), currency), 'Allocated']}
              contentStyle={{
                backgroundColor: '#171725',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '10px',
                fontSize: '12px',
                color: '#F4F4F8',
              }}
              itemStyle={{ color: '#F4F4F8' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="lg:col-span-6 space-y-2.5">
        <p className="text-xs font-medium text-slate-400 mb-3">Category Allocation Share</p>
        {chartData.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4 text-xs py-1 border-b border-white/[0.05] last:border-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-slate-200 truncate">{entry.name}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
              <span className="text-white font-medium">{formatCurrency(entry.value, currency)}</span>
              <span className="text-slate-400 w-12 text-right">{entry.percentage.toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
