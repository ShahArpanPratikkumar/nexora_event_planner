import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { BrandMark, Button, Input, ThemeToggle } from '../components/ui/Primitives';

interface AuthPageProps {
  mode: 'login' | 'register';
  onNavigate: (path: string) => void;
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { login, register, enterDemoMode } = useAuth();
  const { toast } = useToast();

  const [view, setView] = useState<'auth' | 'forgot-request' | 'forgot-reset'>('auth');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoCodeHint, setDemoCodeHint] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateClient = (): boolean => {
    const errs: Record<string, string> = {};
    if (mode === 'register' && name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (mode === 'register' && password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    } else if (mode === 'login' && password.length === 0) {
      errs.password = 'Password is required.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name.trim(), email.trim(), password);
        toast({
          title: 'Account created',
          description: 'Welcome to THE AGENT TRIO. Your workspace is ready.',
          variant: 'success',
        });
      } else {
        await login(email.trim(), password);
        toast({
          title: 'Signed in',
          description: 'Welcome back to your event planning workspace.',
          variant: 'success',
        });
      }
      onNavigate('/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to authenticate right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setDemoCodeHint(res.demoResetCode);
      setResetCode(res.demoResetCode);
      setView('forgot-reset');
      toast({
        title: 'Reset code generated',
        description: `Verification code ${res.demoResetCode} is ready (valid for ${res.expiresInMinutes} min).`,
        variant: 'info',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate reset code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await api.resetPassword({
        email: email.trim(),
        code: resetCode.trim(),
        newPassword,
      });
      toast({
        title: 'Password updated',
        description: 'You can now sign in with your new password.',
        variant: 'success',
      });
      setPassword('');
      setNewPassword('');
      setResetCode('');
      setDemoCodeHint(null);
      setView('auth');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const { demoNotice } = await enterDemoMode();
      toast({
        title: 'Demo Workspace Active',
        description: demoNotice,
        variant: 'info',
      });
      onNavigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo mode.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070A] flex flex-col justify-between px-6 py-8">
      <div className="mx-auto w-full max-w-6xl flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to NEXORA</span>
        </button>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => {
              setView('auth');
              setError(null);
              onNavigate(mode === 'login' ? '/register' : '/login');
            }}
            className="text-xs font-medium text-[#A78BFA] hover:text-white transition-colors cursor-pointer"
          >
            {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>

      <main className="mx-auto w-full max-w-md my-12">
        <div className="rounded-2xl bg-[#101016] border border-white/[0.08] p-8 shadow-2xl shadow-black/50">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-7 h-7" />
            <p className="font-display text-xs font-semibold tracking-wide text-[#A78BFA]">
              NEXORA
            </p>
          </div>

          {view === 'auth' && (
            <>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
                {mode === 'login' ? 'Sign in to your workspace' : 'Create your organizer account'}
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                {mode === 'login'
                  ? 'Access your saved event blueprints, checklists, and AI agent reviews.'
                  : 'Orchestrate Mastermind, Workhorse, and Devil’s Advocate on your next event.'}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-6 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 px-4 py-3 text-xs text-[#FCA5A5]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                {mode === 'register' && (
                  <Input
                    label="Full Name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jordan Patel"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    error={fieldErrors.name}
                    required
                  />
                )}

                <Input
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  placeholder="organizer@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldErrors.email}
                  required
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setView('forgot-request');
                        }}
                        className="text-xs font-medium text-[#A78BFA] hover:text-white transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-11 rounded-lg bg-[#101016] border border-white/10 pl-3.5 pr-11 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#8B5CF6]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="text-xs text-[#FCA5A5]">{fieldErrors.password}</p>
                  )}
                </div>

                <Button type="submit" size="lg" loading={submitting} className="w-full mt-2">
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </Button>
              </form>
            </>
          )}

          {view === 'forgot-request' && (
            <>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#A78BFA]" />
                <span>Reset Password</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Enter your registered email to receive a 6-digit verification code.
              </p>

              {error && (
                <div role="alert" className="mt-5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 px-4 py-3 text-xs text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <form onSubmit={handleForgotRequest} className="mt-6 space-y-4">
                <Input
                  label="Registered Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="organizer@company.com"
                  required
                />
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  Send Reset Code
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setError(null);
                    setView('auth');
                  }}
                >
                  Back to Sign In
                </Button>
              </form>
            </>
          )}

          {view === 'forgot-reset' && (
            <>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
                Set New Password
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Enter the 6-digit verification code and your new password.
              </p>

              {demoCodeHint && (
                <div className="mt-4 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 px-4 py-3 text-xs text-slate-200">
                  Local Verification Code: <strong className="font-mono text-white">{demoCodeHint}</strong>
                </div>
              )}

              {error && (
                <div role="alert" className="mt-4 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 px-4 py-3 text-xs text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <form onSubmit={handleForgotReset} className="mt-5 space-y-4">
                <Input
                  label="6-Digit Verification Code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="123456"
                  required
                />
                <Input
                  label="New Password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  Update Password
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setError(null);
                    setView('auth');
                  }}
                >
                  Cancel
                </Button>
              </form>
            </>
          )}

          <div className="mt-6 pt-6 border-t border-white/[0.08] space-y-3">
            <Button
              type="button"
              variant="secondary"
              loading={demoLoading}
              onClick={handleDemo}
              className="w-full"
            >
              Explore Demo Mode (Sample Blueprints)
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
              <span>Salted scrypt password hashing · Protected user-scoped event data</span>
            </p>
          </div>
        </div>
      </main>

      <div className="text-center text-xs text-slate-500">
        NEXORA — Autonomous Multi-Agent Event Planning
      </div>
    </div>
  );
}
