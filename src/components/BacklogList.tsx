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

const TYPE_INK: Record<BacklogItemType, string> = {
  Feature:     'var(--type-feature)',
  Bug:         'var(--type-bug)',
  Enhancement: 'var(--type-enhancement)',
  Research:    'var(--type-research)',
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

  return (
    <div>
      {/* ── Summary block ──────────────────────────── */}
      <div
        className="px-5 py-5"
        style={{ borderBottom: '2px solid var(--ink)', background: 'var(--cream)' }}
      >
        {/* Headline stats row */}
        <div className="flex items-end gap-8 mb-4 flex-wrap">
          <div>
            <span
              className="font-black leading-none"
              style={{ fontSize: 'clamp(2.4rem,4vw,3.2rem)', letterSpacing: '-0.04em', color: 'var(--ink)' }}
            >
              {items.length}
            </span>
            <p className="font-mono text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--muted)' }}>
              Items
            </p>
          </div>
          <div>
            <span
              className="font-black leading-none"
              style={{ fontSize: 'clamp(2.4rem,4vw,3.2rem)', letterSpacing: '-0.04em', color: 'var(--ink)' }}
            >
              {totalPoints}
            </span>
            <p className="font-mono text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--muted)' }}>
              Story Pts
            </p>
          </div>
          {Object.entries(typeCounts).map(([type, count]) => (
            <div key={type}>
              <span
                className="font-black leading-none"
                style={{
                  fontSize: 'clamp(2.4rem,4vw,3.2rem)',
                  letterSpacing: '-0.04em',
                  color: TYPE_INK[type as BacklogItemType] ?? 'var(--ink)',
                }}
              >
                {count}
              </span>
              <p className="font-mono text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--muted)' }}>
                {type}{count !== 1 ? 's' : ''}
              </p>
            </div>
          ))}
        </div>

        {/* AI summary text */}
        <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)', maxWidth: '560px' }}>
          {summary}
        </p>
      </div>

      {/* ── Item list ──────────────────────────────── */}
      <div>
        {sorted.map((item, index) => (
          <BacklogCard key={item.id} item={item} index={index} />
        ))}
      </div>
    </div>
  );
}
