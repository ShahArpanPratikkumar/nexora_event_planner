import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/utils';

interface CanvasTextProps {
  text: string;
  className?: string;
  backgroundClassName?: string;
  colors?: string[];
  lineGap?: number;
  animationDuration?: number;
}

/**
 * Aceternity UI-inspired CanvasText component.
 * Uses pure text-clipped chromatic gradient + kinetic scanline sheen
 * so it never leaves a rectangular background box over ambient glows.
 */
export function CanvasText({
  text,
  className,
  colors = ['#A78BFA', '#8B5CF6', '#22D3EE', '#A78BFA', '#F59E0B'],
  animationDuration = 6,
}: CanvasTextProps) {
  const shouldReduceMotion = useReducedMotion();
  const gradient = `linear-gradient(110deg, ${colors.join(', ')}, ${colors[0]})`;

  return (
    <motion.span
      className={cn(
        'relative inline-block bg-clip-text text-transparent select-text',
        className,
      )}
      style={{
        backgroundImage: gradient,
        backgroundSize: '220% 100%',
      }}
      animate={
        shouldReduceMotion
          ? undefined
          : {
              backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
            }
      }
      transition={
        shouldReduceMotion
          ? undefined
          : {
              duration: animationDuration,
              repeat: Infinity,
              ease: 'linear',
            }
      }
    >
      {text}
    </motion.span>
  );
}
