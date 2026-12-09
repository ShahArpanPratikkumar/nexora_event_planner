import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Play, RotateCcw } from 'lucide-react';
import {
  BUDGET_CATEGORIES,
  BUDGET_FLEXIBILITIES,
  CURRENCIES,
  EVENT_FORMATS,
  EVENT_TYPES,
  type BudgetFlexibility,
  type CurrencyCode,
  type EventFormat,
  type EventPreferences,
  type EventType,
} from '../../lib/types';
import { parseTimeToMinutes } from '../../lib/validation';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { Button, Input, Select, Textarea } from './ui/Primitives';

const DRAFT_STORAGE_KEY = 'agent_trio_event_wizard_draft_v1';

const STEPS = [
  { id: 1, num: '01', title: 'Event Identity' },
  { id: 2, num: '02', title: 'Event Details' },
  { id: 3, num: '03', title: 'Budget & Resources' },
  { id: 4, num: '04', title: 'Preferences' },
  { id: 5, num: '05', title: 'Final Review' },
] as const;

export interface WizardSubmitPayload {
  eventName: string;
  eventType: EventType;
  eventDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  location: string;
  eventFormat: EventFormat;
  totalBudget: number;
  preferences: EventPreferences;
}

interface WizardState {
  eventName: string;
  eventType: EventType;
  eventDate: string;
  startTime: string;
  endTime: string;
  guestCount: string;
  location: string;
  eventFormat: EventFormat;
  totalBudget: string;
  currency: CurrencyCode;
  budgetFlexibility: BudgetFlexibility;
  spendingPriorities: string[];
  theme: string;
  foodRequirements: string;
  decorationPreferences: string;
  entertainmentRequirements: string;
  specialInstructions: string;
}

function getDefaultFutureDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

function getInitialState(): WizardState {
  const fallback: WizardState = {
    eventName: '',
    eventType: 'Conference',
    eventDate: getDefaultFutureDate(),
    startTime: '09:00',
    endTime: '17:00',
    guestCount: '120',
    location: '',
    eventFormat: 'Indoor',
    totalBudget: '15000',
    currency: 'USD',
    budgetFlexibility: 'Moderate',
    spendingPriorities: ['Venue', 'Food & Catering'],
    theme: 'Modern Minimalist',
    foodRequirements: 'Artisan coffee service, buffet lunch with vegetarian and vegan options',
    decorationPreferences: 'Architectural lighting, clean wayfinding signage, minimal florals',
    entertainmentRequirements: 'Keynote AV sound system and background acoustic music',
    specialInstructions: '',
  };

  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

interface EventWizardProps {
  submitting: boolean;
  onSubmit: (payload: WizardSubmitPayload) => Promise<void>;
}

export function EventWizard({ submitting, onSubmit }: EventWizardProps) {
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<WizardState>(getInitialState);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // ignore storage errors
    }
  }, [form]);

  const update = <K extends keyof WizardState>(key: K, value: WizardState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const togglePriority = (category: string) => {
    setForm((prev) => {
      const exists = prev.spendingPriorities.includes(category);
      const next = exists
        ? prev.spendingPriorities.filter((c) => c !== category)
        : [...prev.spendingPriorities, category];
      return { ...prev, spendingPriorities: next };
    });
  };

  const resetDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setForm(getInitialState());
    setStep(1);
    setErrors({});
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (form.eventName.trim().length < 3) {
        nextErrors.eventName = 'Please enter an event name (at least 3 characters).';
      }
    }

    if (targetStep === 2) {
      if (!form.eventDate) nextErrors.eventDate = 'Please select an event date.';
      const startMin = parseTimeToMinutes(form.startTime);
      const endMin = parseTimeToMinutes(form.endTime);
      if (startMin === null) nextErrors.startTime = 'Use HH:MM format.';
      if (endMin === null) nextErrors.endTime = 'Use HH:MM format.';
      if (startMin !== null && endMin !== null && endMin <= startMin) {
        nextErrors.endTime = 'End time must be after start time.';
      }
      const guests = Number(form.guestCount);
      if (!Number.isInteger(guests) || guests < 1 || guests > 50000) {
        nextErrors.guestCount = 'Guest count must be a whole number between 1 and 50,000.';
      }
      if (form.location.trim().length < 2) {
        nextErrors.location = 'Please enter a city, venue, or platform location.';
      }
    }

    if (targetStep === 3) {
      const budget = Number(form.totalBudget);
      if (!Number.isFinite(budget) || budget < 100) {
        nextErrors.totalBudget = 'Total budget must be at least 100.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(5, s + 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    await onSubmit({
      eventName: form.eventName.trim(),
      eventType: form.eventType,
      eventDate: form.eventDate,
      startTime: form.startTime,
      endTime: form.endTime,
      guestCount: Number(form.guestCount),
      location: form.location.trim(),
      eventFormat: form.eventFormat,
      totalBudget: Number(form.totalBudget),
      preferences: {
        theme: form.theme.trim() || 'Modern',
        foodRequirements: form.foodRequirements.trim(),
        decorationPreferences: form.decorationPreferences.trim(),
        entertainmentRequirements: form.entertainmentRequirements.trim(),
        specialInstructions: form.specialInstructions.trim(),
        budgetFlexibility: form.budgetFlexibility,
        spendingPriorities: form.spendingPriorities,
        currency: form.currency,
      },
    });
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const budgetNumber = Number(form.totalBudget) || 0;
  const guestNumber = Number(form.guestCount) || 1;
  const progressPct = (step / STEPS.length) * 100;

  return (
    <div className="space-y-8">
      {/* Progress & Large Step Indicators */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-slate-400">
            STEP 0{step} / 0{STEPS.length}
          </span>
          <button
            type="button"
            onClick={resetDraft}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Draft</span>
          </button>
        </div>
        <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {STEPS.map((s) => {
            const done = step > s.id;
            const current = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id);
                }}
                disabled={s.id > step}
                className={cn(
                  'rounded-xl border px-3.5 py-3 text-left transition-all',
                  current && 'bg-[#15151E] border-[#8B5CF6]/70 text-white shadow-sm',
                  done && 'bg-[#101016] border-[#22C55E]/35 text-slate-200 cursor-pointer hover:border-[#22C55E]/60',
                  !current && !done && 'bg-[#101016] border-white/[0.06] text-slate-500 cursor-not-allowed',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {s.num}
                  </span>
                  {done && <Check className="w-3.5 h-3.5 text-[#22C55E]" />}
                </div>
                <p className="mt-1 text-xs font-medium truncate">{s.title}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Card with Smooth Step Transitions */}
      <form
        onSubmit={handleFinalSubmit}
        className="rounded-2xl bg-[#101016] border border-white/[0.09] p-6 sm:p-8 shadow-xl shadow-black/40"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {step === 1 && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-white">Event Identity</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Define what you are building so Mastermind can establish the strategic frame.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono text-slate-500 mr-1">Quick Fill:</span>
                    {[
                      {
                        label: 'AI Hackathon',
                        data: {
                          eventName: 'NeuroBuild 24h AI Hackathon',
                          eventType: 'Hackathon' as EventType,
                          eventFormat: 'Hybrid' as EventFormat,
                          guestCount: '300',
                          location: 'San Francisco Tech Hub',
                          totalBudget: '25000',
                          theme: 'Cyber Minimalist',
                          foodRequirements: '24h espresso bar, midnight pizza, high-protein meals & vegan bowls',
                          entertainmentRequirements: 'Live leaderboard screen, demo day stage AV, ambient synth',
                        },
                      },
                      {
                        label: 'Tech Summit',
                        data: {
                          eventName: 'Apex Engineering Summit 2026',
                          eventType: 'Conference' as EventType,
                          eventFormat: 'Indoor' as EventFormat,
                          guestCount: '450',
                          location: 'Austin Convention Hall',
                          totalBudget: '60000',
                          theme: 'Editorial Dark Precision',
                          foodRequirements: 'Artisan breakfast, plated executive lunch, dietary-labeled stations',
                          entertainmentRequirements: 'Dual-track keynote AV, live Q&A mics, acoustic reception',
                        },
                      },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, ...preset.data }));
                          setErrors({});
                        }}
                        className="rounded-md bg-[#15151E] border border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#A78BFA] hover:border-[#8B5CF6]/60 hover:text-white transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Input
                  label="Event Name"
                  placeholder="e.g. Apex AI Engineering Summit 2026"
                  value={form.eventName}
                  onChange={(e) => update('eventName', e.target.value)}
                  error={errors.eventName}
                  required
                />

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">Event Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {EVENT_TYPES.map((type) => {
                      const active = form.eventType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => update('eventType', type)}
                          className={cn(
                            'rounded-xl border px-3 py-3 text-left text-xs font-medium transition-all cursor-pointer',
                            active
                              ? 'bg-[#8B5CF6]/15 border-[#8B5CF6] text-white'
                              : 'bg-[#07070A] border-white/[0.08] text-slate-300 hover:border-white/20',
                          )}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">Event Format</label>
                  <div className="grid grid-cols-3 gap-3">
                    {EVENT_FORMATS.map((fmt) => {
                      const active = form.eventFormat === fmt;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => update('eventFormat', fmt)}
                          className={cn(
                            'rounded-xl border px-4 py-3 text-center text-xs font-semibold transition-all cursor-pointer',
                            active
                              ? 'bg-[#22D3EE]/12 border-[#22D3EE] text-white'
                              : 'bg-[#07070A] border-white/[0.08] text-slate-300 hover:border-white/20',
                          )}
                        >
                          {fmt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-white">Event Details</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Schedule window, guest scale, and venue environment.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Event Date"
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => update('eventDate', e.target.value)}
                    error={errors.eventDate}
                    required
                  />
                  <Input
                    label="Start Time"
                    type="time"
                    value={form.startTime}
                    onChange={(e) => update('startTime', e.target.value)}
                    error={errors.startTime}
                    required
                  />
                  <Input
                    label="End Time"
                    type="time"
                    value={form.endTime}
                    onChange={(e) => update('endTime', e.target.value)}
                    error={errors.endTime}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Estimated Guest Count"
                    type="number"
                    min={1}
                    max={50000}
                    value={form.guestCount}
                    onChange={(e) => update('guestCount', e.target.value)}
                    error={errors.guestCount}
                    required
                  />
                  <Input
                    label="Location / Venue"
                    placeholder="e.g. San Francisco Design Center"
                    value={form.location}
                    onChange={(e) => update('location', e.target.value)}
                    error={errors.location}
                    required
                  />
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-white">Budget & Resources</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Workhorse enforces your hard cap across 9 operational categories.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Total Budget Cap"
                    type="number"
                    min={100}
                    step="100"
                    value={form.totalBudget}
                    onChange={(e) => update('totalBudget', e.target.value)}
                    error={errors.totalBudget}
                    hint={
                      budgetNumber > 0 && guestNumber > 0
                        ? `Approx. ${formatCurrency(budgetNumber / guestNumber, form.currency)} per guest`
                        : undefined
                    }
                    required
                  />
                  <Select
                    label="Currency"
                    value={form.currency}
                    onChange={(e) => update('currency', e.target.value as CurrencyCode)}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">Budget Flexibility</label>
                  <div className="grid grid-cols-3 gap-3">
                    {BUDGET_FLEXIBILITIES.map((flex) => (
                      <button
                        key={flex}
                        type="button"
                        onClick={() => update('budgetFlexibility', flex)}
                        className={cn(
                          'rounded-xl border px-4 py-3 text-center text-xs font-semibold transition-all cursor-pointer',
                          form.budgetFlexibility === flex
                            ? 'bg-[#8B5CF6]/15 border-[#8B5CF6] text-white'
                            : 'bg-[#07070A] border-white/[0.08] text-slate-300 hover:border-white/20',
                        )}
                      >
                        {flex}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">
                    Spending Priorities (Select top focus areas)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_CATEGORIES.filter((c) => c !== 'Miscellaneous').map((cat) => {
                      const active = form.spendingPriorities.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => togglePriority(cat)}
                          className={cn(
                            'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                            active
                              ? 'bg-[#22D3EE]/15 border-[#22D3EE]/60 text-white'
                              : 'bg-[#07070A] border-white/[0.08] text-slate-400 hover:text-white',
                          )}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-white">Preferences & Experience</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Guide theme, hospitality, staging, and special requirements.
                  </p>
                </div>

                <Input
                  label="Theme / Aesthetic Direction"
                  value={form.theme}
                  onChange={(e) => update('theme', e.target.value)}
                  placeholder="e.g. Modern Minimalist, Neon Futurism"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Textarea
                    label="Catering & Food Preferences"
                    value={form.foodRequirements}
                    onChange={(e) => update('foodRequirements', e.target.value)}
                  />
                  <Textarea
                    label="Decoration & Staging Preferences"
                    value={form.decorationPreferences}
                    onChange={(e) => update('decorationPreferences', e.target.value)}
                  />
                </div>

                <Textarea
                  label="Entertainment & AV Requirements"
                  value={form.entertainmentRequirements}
                  onChange={(e) => update('entertainmentRequirements', e.target.value)}
                />

                <Textarea
                  label="Special Requirements / Constraints"
                  placeholder="Accessibility needs, VIP security, noise curfews, backup power..."
                  value={form.specialInstructions}
                  onChange={(e) => update('specialInstructions', e.target.value)}
                />
              </>
            )}

            {step === 5 && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-white">Final Review</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Confirm your brief before dispatching Mastermind, Workhorse, and Devil&apos;s Advocate.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#07070A] border border-white/[0.08] p-5 text-xs">
                  <div>
                    <p className="text-slate-500">Event Name</p>
                    <p className="mt-1 text-sm font-semibold text-white">{form.eventName}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Type & Format</p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {form.eventType} · {form.eventFormat}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Date & Window</p>
                    <p className="mt-1 font-mono text-sm text-white">
                      {formatDate(form.eventDate)} · {form.startTime}–{form.endTime}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Scale & Location</p>
                    <p className="mt-1 text-sm text-white">
                      {Number(form.guestCount).toLocaleString()} guests · {form.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Budget Cap</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#22D3EE]">
                      {formatCurrency(budgetNumber, form.currency)} ({form.budgetFlexibility})
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Theme</p>
                    <p className="mt-1 text-sm text-white">{form.theme || 'Modern'}</p>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Wizard Footer Controls */}
        <div className="mt-8 pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleBack}
            disabled={step === 1 || submitting}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Button>

          {step < 5 ? (
            <Button type="button" onClick={handleNext}>
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button type="submit" loading={submitting}>
              <Play className="w-4 h-4" />
              <span>Launch AI Orchestration</span>
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
