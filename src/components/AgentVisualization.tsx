import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BrainCircuit, Calculator, Cpu, RefreshCcw, ShieldAlert } from 'lucide-react';
import { cn } from '../lib/utils';

type ActiveFocus = 'mastermind' | 'workhorse' | 'devilsAdvocate' | 'core';

const NODES: Array<{
  id: ActiveFocus;
  label: string;
  role: string;
  metric: string;
  color: string;
  border: string;
  dot: string;
  icon: React.ComponentType<{ className?: string }>;
  position: string;
}> = [
  {
    id: 'mastermind',
    label: 'Mastermind',
    role: 'Strategy & Timeline',
    metric: 'Phase Blueprint · HH:MM',
    color: 'text-[#A78BFA]',
    border: 'border-[#8B5CF6]/40 hover:border-[#8B5CF6]/80',
    dot: 'bg-[#8B5CF6]',
    icon: BrainCircuit,
    position: 'top-3 left-3 sm:top-5 sm:left-5',
  },
  {
    id: 'workhorse',
    label: 'Workhorse',
    role: 'Budget & Execution',
    metric: '9 Categories · Task Matrix',
    color: 'text-[#22D3EE]',
    border: 'border-[#22D3EE]/40 hover:border-[#22D3EE]/80',
    dot: 'bg-[#22D3EE]',
    icon: Calculator,
    position: 'top-3 right-3 sm:top-5 sm:right-5',
  },
  {
    id: 'devilsAdvocate',
    label: "Devil's Advocate",
    role: 'Audit & Risk Loop',
    metric: 'Conflict & Reserve Audit',
    color: 'text-[#F59E0B]',
    border: 'border-[#F59E0B]/40 hover:border-[#F59E0B]/80',
    dot: 'bg-[#F59E0B]',
    icon: ShieldAlert,
    position: 'bottom-3 left-1/2 -translate-x-1/2 sm:bottom-5',
  },
];

export function AgentVisualization() {
  const [focus, setFocus] = useState<ActiveFocus>('core');

  return (
    <div className="relative rounded-2xl bg-[#101016] border border-white/[0.09] p-5 sm:p-6 overflow-hidden shadow-2xl shadow-black/60">
      {/* Subtle architectural grid */}
      <div aria-hidden="true" className="absolute inset-0 bg-grid-subtle opacity-60 pointer-events-none" />

      {/* Header Telemetry Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07] text-xs">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
          </span>
          <span className="font-mono text-slate-300 tracking-tight">ORCHESTRATION_OS // LIVE_TOPOLOGY</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400 tabular-nums">3-AGENT LOOP</span>
      </div>

      {/* Main Interactive Topology Canvas */}
      <div className="relative z-10 h-[370px] sm:h-[410px] w-full mt-2">
        {/* Animated SVG Connection Paths & Flowing Particles */}
        <svg
          viewBox="0 0 600 400"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full pointer-events-none"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id="path-violet" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="path-cyan" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="path-amber" x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* Outer triangular collaboration loop */}
          <path
            d="M 135 80 Q 300 45 465 80"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M 480 105 Q 495 245 350 318"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M 250 318 Q 105 245 120 105"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Spokes to Central Event Intelligence Core (300, 195) */}
          <path
            id="spoke-mastermind"
            d="M 140 90 C 200 130, 240 160, 275 182"
            stroke="url(#path-violet)"
            strokeWidth="2"
          />
          <path
            id="spoke-workhorse"
            d="M 460 90 C 400 130, 360 160, 325 182"
            stroke="url(#path-cyan)"
            strokeWidth="2"
          />
          <path
            id="spoke-advocate"
            d="M 300 308 C 300 265, 300 245, 300 225"
            stroke="url(#path-amber)"
            strokeWidth="2"
          />

          {/* Flowing Particles along spokes */}
          <circle r="3.5" fill="#A78BFA">
            <animateMotion dur="2.6s" repeatCount="indefinite" path="M 140 90 C 200 130, 240 160, 275 182" />
          </circle>
          <circle r="3.5" fill="#22D3EE">
            <animateMotion dur="2.8s" begin="0.7s" repeatCount="indefinite" path="M 460 90 C 400 130, 360 160, 325 182" />
          </circle>
          <circle r="3.5" fill="#F59E0B">
            <animateMotion dur="2.4s" begin="1.3s" repeatCount="indefinite" path="M 300 308 C 300 265, 300 245, 300 225" />
          </circle>

          {/* Subtle orbital ring around core */}
          <circle
            cx="300"
            cy="195"
            r="56"
            stroke="rgba(139,92,246,0.22)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
        </svg>

        {/* Central Event Intelligence Core */}
        <motion.button
          type="button"
          onClick={() => setFocus('core')}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.98 }}
          className={cn(
            'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full flex flex-col items-center justify-center text-center transition-all cursor-pointer',
            'bg-[#15151E] border',
            focus === 'core'
              ? 'border-[#8B5CF6]/80 shadow-[0_0_40px_rgba(139,92,246,0.22)]'
              : 'border-white/15 hover:border-[#8B5CF6]/50',
          )}
        >
          <Cpu className="w-5 h-5 text-[#A78BFA] mb-1" />
          <span className="font-display text-[11px] font-bold tracking-tight text-white leading-tight">
            EVENT CORE
          </span>
          <span className="font-mono text-[9px] text-slate-400 mt-0.5">SYNCED</span>
        </motion.button>

        {/* Three Agent Nodes */}
        {NODES.map((node, i) => {
          const Icon = node.icon;
          const isFocused = focus === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              onClick={() => setFocus(node.id)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.12 + i * 0.1 }}
              className={cn(
                'absolute w-[168px] sm:w-[210px] rounded-xl bg-[#15151E]/95 backdrop-blur-md border p-3 text-left transition-all cursor-pointer',
                node.position,
                node.border,
                isFocused && 'ring-1 ring-white/25 bg-[#1B1B26]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={cn('w-4 h-4 shrink-0', node.color)} />
                  <span className="text-xs font-semibold text-white truncate">{node.label}</span>
                </div>
                <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', node.dot)} />
              </div>
              <p className="mt-1 text-[11px] text-slate-400 truncate">{node.role}</p>
              <p className="mt-1.5 font-mono text-[10px] text-slate-500 truncate">{node.metric}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Bottom Live Status Readout */}
      <div className="relative z-10 mt-2 pt-3.5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <RefreshCcw className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
          <span>
            {focus === 'core' && 'Bounded self-correction routes conflicts back to the responsible agent.'}
            {focus === 'mastermind' && 'Mastermind structures chronological phases, dependencies, and role owners.'}
            {focus === 'workhorse' && 'Workhorse verifies 9-category budget math and generates due-dated tasks.'}
            {focus === 'devilsAdvocate' && "Devil's Advocate challenges timelines, reserves, and venue blind spots."}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#A78BFA]">
          {focus === 'core' ? 'READY' : focus.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
