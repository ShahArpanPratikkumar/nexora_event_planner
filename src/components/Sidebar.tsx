import React, { useState } from 'react';
import {
  BarChart3,
  Bot,
  CalendarDays,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { BrandMark, ThemeToggle } from './ui/Primitives';

interface SidebarProps {
  currentPath: string;
  activeView?: string;
  onNavigate: (path: string) => void;
}

export function DashboardSidebar({ currentPath, activeView, onNavigate }: SidebarProps) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { id: 'events', label: 'My Events', path: '/dashboard?view=events', icon: CalendarDays },
    { id: 'create', label: 'Create Event', path: '/create-event', icon: CalendarPlus },
    { id: 'agents', label: 'AI Agents', path: '/dashboard?view=agents', icon: Bot },
    { id: 'analytics', label: 'Analytics', path: '/dashboard?view=analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', path: '/dashboard?view=settings', icon: Settings },
  ];

  const handleGo = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    onNavigate('/');
  };

  const isItemActive = (itemId: string, itemPath: string) => {
    if (currentPath === '/create-event') return itemId === 'create';
    if (currentPath.startsWith('/events/')) return itemId === 'events';
    if (currentPath === '/dashboard') {
      const currentView = activeView || 'overview';
      return itemId === currentView;
    }
    return currentPath === itemPath;
  };

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#0B0B10] border-r border-white/[0.08]">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => handleGo('/')}
            className="flex items-center gap-2.5 font-display text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark className="w-7 h-7" />
            <span>NEXORA</span>
          </button>
          <div className="flex items-center gap-1.5">
            <ThemeToggle className="hidden lg:inline-flex h-8 w-8" />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-4 pt-5 pb-2">
          <p className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-slate-500">
            Command Center
          </p>
        </div>

        <nav aria-label="Workspace navigation" className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.id, item.path);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.path)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap cursor-pointer',
                  active
                    ? 'bg-[#8B5CF6]/15 text-white border border-[#8B5CF6]/35 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent',
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-[#A78BFA]' : 'text-slate-400')} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mx-3 mt-6 rounded-xl bg-[#101016] border border-white/[0.07] p-4 space-y-2.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Active Trio
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#A78BFA] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
                Mastermind
              </span>
              <span className="text-slate-500 font-mono text-[10px]">STRAT</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#22D3EE] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
                Workhorse
              </span>
              <span className="text-slate-500 font-mono text-[10px]">EXEC</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#F59E0B] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                Devil&apos;s Adv.
              </span>
              <span className="text-slate-500 font-mono text-[10px]">AUDIT</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-white/[0.08] space-y-3">
        {user && (
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-xs font-bold text-[#A78BFA] shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-slate-400 truncate">
                {user.email}
                {user.isDemo ? ' · Demo' : ''}
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {content}
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between px-4 bg-[#0B0B10]/95 backdrop-blur-md border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => handleGo('/dashboard')}
          className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-white whitespace-nowrap"
        >
          <BrandMark className="w-6 h-6" />
          <span>NEXORA</span>
        </button>
        <div className="flex items-center gap-2">
          <ThemeToggle className="h-8 w-8" />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open workspace navigation"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.06]"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {content}
          </div>
        </div>
      )}
    </>
  );
}

export const Sidebar = DashboardSidebar;
