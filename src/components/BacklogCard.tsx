'use client';

import { BacklogItem, BacklogPriority, BacklogItemType } from '@/types/backlog';
import { useState } from 'react';

const PRIORITY_STYLES: Record<BacklogPriority, { badge: string; dot: string }> = {
  Critical: { badge: 'bg-red-500/20 text-red-300 border-red-500/30', dot: 'bg-red-400' },
  High: { badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30', dot: 'bg-orange-400' },
  Medium: { badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', dot: 'bg-yellow-400' },
  Low: { badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30', dot: 'bg-blue-400' },
};

const TYPE_STYLES: Record<BacklogItemType, string> = {
  Feature: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  Bug: 'bg-red-500/20 text-red-300 border-red-500/30',
  Enhancement: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  Research: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
};

const TYPE_ICONS: Record<BacklogItemType, string> = {
  Feature: '✦',
  Bug: '⚠',
  Enhancement: '↑',
  Research: '◎',
};

interface BacklogCardProps {
  item: BacklogItem;
  index: number;
}

export default function BacklogCard({ item, index }: BacklogCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const priorityStyle = PRIORITY_STYLES[item.priority];
  const typeStyle = TYPE_STYLES[item.type];
  const typeIcon = TYPE_ICONS[item.type];

  const copyItem = async () => {
    const text = [
      `## ${item.title}`,
      `**Type:** ${item.type} | **Priority:** ${item.priority} | **Story Points:** ${item.storyPoints}`,
      ``,
      `**User Story:**`,
      item.userStory,
      ``,
      `**Acceptance Criteria:**`,
      ...item.acceptanceCriteria.map((ac) => `- ${ac}`),
      ``,
      `**Tags:** ${item.tags.join(', ')}`,
      ``,
      `**Source:** "${item.sourceQuote}"`,
    ].join('\n');

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="card-glow animate-fade-in-up rounded-xl bg-slate-900 border border-slate-800 transition-all duration-300 overflow-hidden"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Card Header */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border ${typeStyle}`}
            >
              <span>{typeIcon}</span>
              {item.type}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${priorityStyle.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${priorityStyle.dot}`} />
              {item.priority}
            </span>
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold border bg-slate-700/50 text-slate-300 border-slate-600/50">
              {item.storyPoints} {item.storyPoints === 1 ? 'pt' : 'pts'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={copyItem}
              title="Copy as Markdown"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-colors text-xs"
            >
              {copied ? '✓' : '⎘'}
            </button>
            <button
              onClick={() => setExpanded(!expanded)}
              title={expanded ? 'Collapse' : 'Expand'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <svg
                className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>

        <h3 className="text-base font-semibold text-slate-100 leading-snug mb-2">{item.title}</h3>

        <p className="text-sm text-slate-400 italic leading-relaxed">
          &ldquo;{item.sourceQuote}&rdquo;
        </p>
      </div>

      {/* User Story — always visible */}
      <div className="px-5 pb-4">
        <div className="rounded-lg bg-violet-500/5 border border-violet-500/15 p-3">
          <p className="text-xs font-medium text-violet-400 mb-1 uppercase tracking-wide">User Story</p>
          <p className="text-sm text-slate-300 leading-relaxed">{item.userStory}</p>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-slate-800 pt-4">
          {/* Acceptance Criteria */}
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">
              Acceptance Criteria
            </p>
            <ul className="space-y-1.5">
              {item.acceptanceCriteria.map((ac, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                  <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                    {i + 1}
                  </span>
                  <span>{ac}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tags */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Tags:</span>
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-400 border border-slate-700"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
