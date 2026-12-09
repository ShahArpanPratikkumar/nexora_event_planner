import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from './ui/Primitives';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate('/');
    }
  };

  return (
    <footer className="border-t border-white/[0.08] bg-[#07070A]">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 font-display text-sm font-bold tracking-tight text-white cursor-pointer"
            >
              <BrandMark className="w-7 h-7" />
              <span>NEXORA</span>
            </button>
            <p className="text-xs font-medium text-[#A78BFA]">
              Three Minds. One Extraordinary Event.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              An autonomous multi-agent event intelligence platform uniting strategy, execution,
              and adversarial validation in a single verified workflow.
            </p>
          </div>

          {/* Product */}
          <div className="lg:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Product</p>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <button type="button" onClick={() => scrollTo('product')} className="hover:text-white transition-colors cursor-pointer">
                  Command Center
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('how-it-works')} className="hover:text-white transition-colors cursor-pointer">
                  Orchestration Loop
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('about')} className="hover:text-white transition-colors cursor-pointer">
                  The Three Agents
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/create-event')} className="hover:text-white transition-colors cursor-pointer">
                  Create Event
                </button>
              </li>
            </ul>
          </div>

          {/* Features */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Capabilities</p>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <button type="button" onClick={() => scrollTo('features')} className="hover:text-white transition-colors cursor-pointer">
                  Intelligent Scheduling
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('features')} className="hover:text-white transition-colors cursor-pointer">
                  Adaptive Budget Engine
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('features')} className="hover:text-white transition-colors cursor-pointer">
                  Risk Intelligence
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('features')} className="hover:text-white transition-colors cursor-pointer">
                  Self-Correcting Workflow
                </button>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Resources</p>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate('/login')} className="hover:text-white transition-colors cursor-pointer">
                  Sign In to Workspace
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/register')} className="hover:text-white transition-colors cursor-pointer">
                  Create Free Account
                </button>
              </li>
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  <span>GitHub Repository</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@theagenttrio.ai"
                  className="hover:text-white transition-colors"
                >
                  hello@theagenttrio.ai
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/[0.07] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} NEXORA. All rights reserved.</p>
          <p className="font-mono">Multi-Agent Event Intelligence OS</p>
        </div>
      </div>
    </footer>
  );
}
