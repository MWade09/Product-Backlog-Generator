'use client';

import { BacklogItem, BacklogPriority, BacklogItemType } from '@/types/backlog';
import { useState } from 'react';

const P: Record<BacklogPriority, { ink: string; bg: string; cls: string }> = {
  Critical: { ink: 'var(--priority-critical-ink)', bg: 'var(--priority-critical-bg)', cls: 'priority-critical' },
  High:     { ink: 'var(--priority-high-ink)',     bg: 'var(--priority-high-bg)',     cls: 'priority-high'     },
  Medium:   { ink: 'var(--priority-medium-ink)',   bg: 'var(--priority-medium-bg)',   cls: 'priority-medium'   },
  Low:      { ink: 'var(--priority-low-ink)',      bg: 'var(--priority-low-bg)',      cls: 'priority-low'      },
};

const T: Record<BacklogItemType, { abbr: string }> = {
  Feature:     { abbr: 'F' },
  Bug:         { abbr: 'B' },
  Enhancement: { abbr: 'E' },
  Research:    { abbr: 'R' },
};

interface BacklogCardProps {
  item: BacklogItem;
  index: number;
}

export default function BacklogCard({ item, index }: BacklogCardProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const pm = P[item.priority];
  const tm = T[item.type];

  const copyMarkdown = async () => {
    const md = [
      `## ${item.title}`,
      ``,
      `**Type:** ${item.type}  |  **Priority:** ${item.priority}  |  **Points:** ${item.storyPoints}`,
      ``,
      `> ${item.userStory}`,
      ``,
      `**Acceptance Criteria**`,
      ...item.acceptanceCriteria.map((c) => `- [ ] ${c}`),
      ``,
      `**Tags:** ${item.tags.join(', ')}`,
      ``,
      `*"${item.sourceQuote}"*`,
    ].join('\n');
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article
      className={`slide-in ${pm.cls}`}
      style={{
        animationDelay: `${index * 45}ms`,
        borderTop: '1px solid var(--rule)',
        borderRight: '1px solid var(--rule)',
        borderBottom: '1px solid var(--rule)',
        background: 'var(--paper)',
      }}
    >
      {/* ── Meta strip ─────────────────────────────── */}
      <div
        className="flex items-center gap-3 px-4 py-2 flex-wrap"
        style={{ background: pm.bg, borderBottom: '1px solid var(--rule)' }}
      >
        {/* Type monogram */}
        <span
          className="font-black text-xs w-5 h-5 flex items-center justify-center shrink-0 select-none"
          style={{ background: 'var(--ink)', color: 'var(--paper)' }}
          title={item.type}
        >
          {tm.abbr}
        </span>

        <span
          className="font-mono text-xs font-bold uppercase tracking-wider"
          style={{ color: pm.ink }}
        >
          {item.priority}
        </span>

        <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
          {item.type}
        </span>

        <span className="font-mono text-xs ml-auto" style={{ color: 'var(--muted)' }}>
          {item.id}
        </span>

        <span
          className="font-mono text-xs px-1.5 py-0.5"
          style={{ border: '1px solid var(--rule)', color: 'var(--muted)' }}
        >
          {item.storyPoints} {item.storyPoints === 1 ? 'pt' : 'pts'}
        </span>

        <button
          onClick={copyMarkdown}
          className="font-mono text-xs px-2 py-0.5 transition-colors"
          style={
            copied
              ? { background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)' }
              : { border: '1px solid var(--rule)', color: 'var(--muted)' }
          }
        >
          {copied ? 'Copied' : 'Copy MD'}
        </button>

        <button
          onClick={() => setOpen(!open)}
          className="font-mono text-xs px-2 py-0.5"
          style={{ border: '1px solid var(--rule)', color: 'var(--muted)' }}
        >
          {open ? 'Less ▲' : 'More ▼'}
        </button>
      </div>

      {/* ── Title + user story ─────────────────────── */}
      <div className="px-5 py-4">
        <h3
          className="font-black text-base leading-snug mb-3"
          style={{ letterSpacing: '-0.025em', color: 'var(--ink)' }}
        >
          {item.title}
        </h3>

        <p
          className="font-mono text-xs leading-relaxed"
          style={{ color: 'var(--muted)' }}
        >
          {item.userStory}
        </p>

        <p
          className="text-xs italic mt-3 leading-relaxed"
          style={{
            color: 'var(--muted)',
            borderLeft: '2px solid var(--rule)',
            paddingLeft: '10px',
          }}
        >
          &ldquo;{item.sourceQuote}&rdquo;
        </p>
      </div>

      {/* ── Expanded: AC + tags ────────────────────── */}
      {open && (
        <div
          className="px-5 pb-5 pt-4"
          style={{ borderTop: '1px solid var(--rule)' }}
        >
          <p
            className="font-mono text-xs uppercase tracking-widest mb-3"
            style={{ color: 'var(--muted)' }}
          >
            Acceptance Criteria
          </p>
          <ol className="space-y-2.5">
            {item.acceptanceCriteria.map((ac, i) => (
              <li key={i} className="flex gap-3 text-sm" style={{ lineHeight: '1.6' }}>
                <span
                  className="font-mono font-bold text-xs shrink-0 mt-0.5"
                  style={{ color: pm.ink, minWidth: '20px' }}
                >
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span style={{ color: 'var(--ink)' }}>{ac}</span>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap gap-2 mt-5">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="font-mono text-xs px-2 py-0.5"
                style={{ border: '1px solid var(--rule)', color: 'var(--muted)' }}
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
