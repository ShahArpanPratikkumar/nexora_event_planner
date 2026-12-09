import React, { useEffect } from 'react';
import { Loader2, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#15151E] text-slate-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer shrink-0',
        className,
      )}
    >
      {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F59E0B]" /> : <Moon className="w-4 h-4 text-[#8B5CF6]" />}
    </button>
  );
}

export function BrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8"
        fill="#101016"
        stroke="rgba(255,255,255,0.12)"
      />
      {/* Mastermind (Violet) */}
      <circle cx="16" cy="9.5" r="3" fill="#8B5CF6" />
      {/* Workhorse (Cyan) */}
      <circle cx="10" cy="21" r="3" fill="#22D3EE" />
      {/* Devil's Advocate (Amber) */}
      <circle cx="22" cy="21" r="3" fill="#F59E0B" />
      {/* Orchestration Triangle */}
      <path
        d="M16 12.5L11.5 18.5M16 12.5L20.5 18.5M13 21H19"
        stroke="rgba(255,255,255,0.38)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'primary' &&
          'bg-[#8B5CF6] text-white hover:bg-[#7C3AED] active:scale-[0.985] shadow-[0_1px_2px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]',
        variant === 'secondary' &&
          'bg-[#15151E] text-slate-100 border border-white/10 hover:border-white/20 hover:bg-[#1B1B26]',
        variant === 'ghost' && 'text-slate-300 hover:text-white hover:bg-white/[0.06]',
        variant === 'danger' &&
          'bg-[#EF4444]/15 text-[#FCA5A5] border border-[#EF4444]/35 hover:bg-[#EF4444]/25 hover:text-white',
        size === 'sm' && 'h-9 px-3.5 text-xs',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-6 text-sm font-semibold',
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-300">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full h-11 rounded-lg bg-[#101016] border border-white/10 px-3.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#8B5CF6]',
          error && 'border-[#EF4444]/70 focus:border-[#EF4444]',
          className,
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#FCA5A5]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, className, id, ...props }: TextareaProps) {
  const inputId = id || (label ? `ta-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-300">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          'w-full rounded-lg bg-[#101016] border border-white/10 p-3.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#8B5CF6] min-h-[96px]',
          error && 'border-[#EF4444]/70 focus:border-[#EF4444]',
          className,
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#FCA5A5]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export function Select({ label, error, className, id, children, ...props }: SelectProps) {
  const inputId = id || (label ? `sel-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-300">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={cn(
          'w-full h-11 rounded-lg bg-[#101016] border border-white/10 px-3.5 text-sm text-white transition-colors focus:border-[#8B5CF6]',
          error && 'border-[#EF4444]/70 focus:border-[#EF4444]',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-[#FCA5A5]">{error}</p>}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  color = 'violet',
  label,
  showValue = false,
  className,
}: {
  value: number;
  max?: number;
  color?: 'violet' | 'cyan' | 'green' | 'amber' | 'red';
  label?: string;
  showValue?: boolean;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const barColors = {
    violet: 'bg-[#8B5CF6]',
    cyan: 'bg-[#22D3EE]',
    green: 'bg-[#22C55E]',
    amber: 'bg-[#F59E0B]',
    red: 'bg-[#EF4444]',
  };
  return (
    <div className={cn('space-y-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label && <span className="text-slate-400">{label}</span>}
          {showValue && <span className="font-mono tabular-nums text-slate-200">{pct.toFixed(0)}%</span>}
        </div>
      )}
      <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColors[color])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-lg bg-white/[0.06]', className)}
    />
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full rounded-2xl bg-[#15151E] border border-white/10 shadow-2xl shadow-black/70 max-h-[90vh] flex flex-col',
          maxWidth,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08]">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-white">
              {title}
            </h2>
            {description && <p className="mt-1 text-xs text-slate-400">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
