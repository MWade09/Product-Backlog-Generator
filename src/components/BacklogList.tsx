'use client';

import { BacklogItem, BacklogPriority, BacklogItemType } from '@/types/backlog';
import BacklogCard from './BacklogCard';

interface BacklogListProps {
  items: BacklogItem[];
  summary: string;
}

const PRIORITY_ORDER: Record<BacklogPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export default function BacklogList({ items, summary }: BacklogListProps) {
  const sorted = [...items].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  const typeCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1;
    return acc;
  }, {});

  const totalPoints = items.reduce((sum, item) => sum + item.storyPoints, 0);

  const TYPE_COLORS: Record<BacklogItemType, string> = {
    Feature: 'text-violet-400',
    Bug: 'text-red-400',
    Enhancement: 'text-emerald-400',
    Research: 'text-sky-400',
  };

  return (
    <div className="space-y-6">
      {/* Summary card */}
      <div className="rounded-xl bg-gradient-to-r from-violet-500/10 to-sky-500/10 border border-violet-500/20 p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-violet-400 pulse-ring" />
          <span className="text-xs font-semibold text-violet-400 uppercase tracking-wider">AI Summary</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed mb-4">{summary}</p>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-2xl font-bold text-slate-100">{items.length}</div>
            <div className="text-xs text-slate-400 mt-0.5">Backlog Items</div>
          </div>
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-2xl font-bold text-slate-100">{totalPoints}</div>
            <div className="text-xs text-slate-400 mt-0.5">Story Points</div>
          </div>
          {Object.entries(typeCounts).map(([type, count]) => (
            <div key={type} className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
              <div className={`text-2xl font-bold ${TYPE_COLORS[type as BacklogItemType] ?? 'text-slate-100'}`}>
                {count}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{type}s</div>
            </div>
          ))}
        </div>
      </div>

      {/* Items */}
      <div className="space-y-4">
        {sorted.map((item, index) => (
          <BacklogCard key={item.id} item={item} index={index} />
        ))}
      </div>
    </div>
  );
}
