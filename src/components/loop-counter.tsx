// src/components/loop-counter.tsx
"use client";

import type { FC } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface LoopCounterProps {
  completed: number;
  total: number;
}

export const LoopCounter: FC<LoopCounterProps> = ({ completed, total }) => {
  const remaining = Math.max(0, total - completed);

  return (
    <div className="flex flex-col items-center mt-6 sm:mt-8 w-full max-w-xs">
      <div className="flex justify-between w-full text-sm font-medium text-foreground/80 mb-2 px-1">
        <span>Round {completed + 1} of {total}</span>
        <span>{remaining} remaining</span>
      </div>
      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-500 ease-out"
          style={{ width: `${(completed / total) * 100}%` }}
        />
      </div>
    </div>
  );
};
