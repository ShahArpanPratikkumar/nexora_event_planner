import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { BrandMark, Button, ThemeToggle } from './ui/Primitives';

interface NavbarProps {
  onNavigate: (path: string) => void;
}

const NAV_LINKS = [
  { label: 'Product', href: '#product' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
];

export function Navbar({ onNavigate }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLink = (href: string) => {
    setMobileOpen(false);
    if (href.startsWith('#')) {
      const target = document.getElementById(href.slice(1));
      target?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    onNavigate(href);
  };

  return (
    <header
      className={cn(
        'fixed top-0 inset-x-0 z-40 transition-all duration-300',
        scrolled || mobileOpen
          ? 'bg-[#07070A]/85 backdrop-blur-xl border-b border-white/[0.08]'
          : 'bg-transparent border-b border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6">
        {/* Left: Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-2.5 font-display text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <BrandMark className="w-7 h-7 transition-transform duration-200 group-hover:scale-105" />
          <span>NEXORA</span>
        </button>

        {/* Center: Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => handleLink(link.href)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Right: Theme Toggle + Sign In + Get Started */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate(user ? '/dashboard' : '/login')}
          >
            {user ? 'Dashboard' : 'Sign In'}
          </Button>
          <Button
            size="sm"
            onClick={() => onNavigate(user ? '/create-event' : '/register')}
          >
            {user ? 'Create Event' : 'Get Started'}
          </Button>
        </div>

        {/* Mobile menu toggle */}
        <div className="md:hidden flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.06]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#07070A]/95 backdrop-blur-xl px-6 py-5 space-y-4">
          <div className="flex flex-col gap-1 text-sm font-medium text-slate-200">
            {NAV_LINKS.map((link) => (
              <button
                key={link.href}
                type="button"
                onClick={() => handleLink(link.href)}
                className="py-2.5 text-left text-slate-300 hover:text-white transition-colors"
              >
                {link.label}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-white/[0.08] grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => handleLink(user ? '/dashboard' : '/login')}
            >
              {user ? 'Dashboard' : 'Sign In'}
            </Button>
            <Button
              className="w-full"
              onClick={() => handleLink(user ? '/create-event' : '/register')}
            >
              {user ? 'Create Event' : 'Get Started'}
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
