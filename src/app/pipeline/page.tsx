'use client';

import { useEffect, useState, useCallback } from 'react';
import type { PipelineEntry, BacklogItem } from '@/types/backlog';

// ─── Constants ───────────────────────────────────────────────────────────────

const TYPE_MONOGRAM: Record<string, string> = {
  Feature: 'F', Bug: 'B', Enhancement: 'E', Research: 'R',
};

const TYPE_COLOR: Record<string, string> = {
  Feature: 'var(--blue)',
  Bug: 'var(--red)',
  Enhancement: 'var(--green)',
  Research: 'var(--amber)',
};

const PRIORITY_COLOR: Record<string, string> = {
  Critical: 'var(--red)',
  High: '#E05C00',
  Medium: 'var(--amber)',
  Low: 'var(--muted)',
};

const DEST_LABELS: Record<string, string> = {
  github: 'GitHub',
  linear: 'Linear',
  jira: 'Jira',
  slack: 'Slack',
};

// ─── Types ───────────────────────────────────────────────────────────────────

interface PipelineState {
  entries: PipelineEntry[];
  configuredDestinations: string[];
}

// ─── Page component ──────────────────────────────────────────────────────────

export default function PipelinePage() {
  const [data, setData] = useState<PipelineState>({ entries: [], configuredDestinations: [] });
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pushing, setPushing] = useState<string | null>(null); // `${entryId}:${itemId}:${dest}`
  const [localRefs, setLocalRefs] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [pushError, setPushError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/pipeline');
      if (res.ok) {
        const json = (await res.json()) as PipelineState;
        setData(json);
        setLastRefresh(new Date());
      }
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handlePush = async (entryId: string, item: BacklogItem, destination: string) => {
    const key = `${entryId}:${item.id}:${destination}`;
    setPushing(key);
    setPushError(null);
    try {
      const res = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entryId, itemId: item.id, destination }),
      });
      const json = (await res.json()) as { ref?: string; error?: string };
      if (res.ok && json.ref) {
        setLocalRefs(prev => ({ ...prev, [key]: json.ref! }));
        await fetchData();
      } else {
        setPushError(json.error ?? 'Push failed.');
      }
    } catch {
      setPushError('Network error — push failed.');
    } finally {
      setPushing(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this pipeline entry? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await fetch(`/api/pipeline?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setData(d => ({ ...d, entries: d.entries.filter(e => e.id !== id) }));
    } finally {
      setDeleting(null);
    }
  };

  const getPushRef = (entry: PipelineEntry, itemId: string, dest: string): string | null =>
    entry.pushed[`${itemId}:${dest}`] ??
    localRefs[`${entry.id}:${itemId}:${dest}`] ??
    null;

  const totalItems  = data.entries.reduce((s, e) => s + e.backlogItems.length, 0);
  const totalPushed = data.entries.reduce((s, e) => s + Object.keys(e.pushed).length, 0);

  return (
    <>
      {/* ── Page title ── */}
      <div style={{ borderBottom: '1.5px solid var(--rule)', background: 'var(--cream)' }}>
        <div className="max-w-7xl mx-auto px-6 py-10">
          <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
            System Pipeline
          </p>
          <h1
            className="font-black leading-none"
            style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', letterSpacing: '-0.04em' }}
          >
            Auto&#8209;Ingested<br />
            <span style={{ color: 'var(--red)' }}>Results</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--muted)', maxWidth: '520px' }}>
            Every webhook hit to{' '}
            <code style={{ color: 'var(--ink)', fontSize: '0.8em' }}>/api/ingest</code>{' '}
            is processed automatically and stored here. Review items, then push directly to
            GitHub, Linear, Jira, or Slack to close the loop.
          </p>
        </div>
      </div>

      {/* ── Stats bar ── */}
      <div style={{ borderBottom: '2.5px solid var(--ink)', background: 'var(--paper)' }}>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            {[
              { label: 'Pipeline Entries',    value: String(data.entries.length), color: 'var(--ink)' },
              { label: 'Items Generated',     value: String(totalItems),          color: 'var(--ink)' },
              {
                label: 'Pushed to Tools',
                value: String(totalPushed),
                color: totalPushed > 0 ? 'var(--green)' : 'var(--rule)',
              },
              {
                label: 'Destinations Ready',
                value: String(data.configuredDestinations.length),
                color: data.configuredDestinations.length > 0 ? 'var(--green)' : 'var(--rule)',
              },
            ].map(({ label, value, color }) => (
              <div key={label}>
                <span
                  className="font-black block leading-none"
                  style={{ fontSize: 'clamp(1.8rem, 3vw, 2.6rem)', letterSpacing: '-0.04em', color }}
                >
                  {value}
                </span>
                <p className="font-mono text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--muted)' }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">

        {/* Toolbar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
              {loading ? 'Loading…' : `${data.entries.length} entr${data.entries.length === 1 ? 'y' : 'ies'}`}
            </span>
            {!loading && (
              <span className="font-mono text-xs" style={{ color: 'var(--rule)' }}>
                · refreshed {lastRefresh.toLocaleTimeString()}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {data.configuredDestinations.length === 0 && !loading && data.entries.length > 0 && (
              <span className="font-mono text-xs hidden sm:block" style={{ color: 'var(--amber)' }}>
                ⚠ No destinations configured
              </span>
            )}
            <button
              onClick={fetchData}
              className="font-mono text-xs px-3 py-1"
              style={{
                border: '1px solid var(--ink)',
                background: 'transparent',
                color: 'var(--ink)',
                cursor: 'pointer',
              }}
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        {/* Push error banner */}
        {pushError && (
          <div
            className="mb-4 px-4 py-3 font-mono text-xs flex items-center justify-between"
            style={{ border: '1px solid var(--red)', color: 'var(--red)', background: 'var(--paper)' }}
          >
            <span>Push failed: {pushError}</span>
            <button
              onClick={() => setPushError(null)}
              style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && data.entries.length === 0 ? (
          <div style={{ border: '2.5px dashed var(--rule)', padding: '56px 32px', textAlign: 'center' }}>
            <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
              No entries yet
            </p>
            <p className="text-sm mb-4" style={{ color: 'var(--muted)', lineHeight: '1.7' }}>
              POST feedback to{' '}
              <code style={{ color: 'var(--ink)' }}>/api/ingest</code>{' '}
              and results will appear here automatically.
            </p>
            <pre
              className="font-mono text-xs text-left inline-block px-4 py-3"
              style={{
                background: 'var(--cream)',
                border: '1px solid var(--rule)',
                color: 'var(--ink)',
                lineHeight: '1.8',
              }}
            >{`curl -X POST /api/ingest \\
  -H "x-api-key: YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"feedback":"...", "source":"my-app"}'`}</pre>
          </div>
        ) : (

          /* Entry list */
          <div style={{ border: '2.5px solid var(--ink)' }}>
            {data.entries.map((entry, idx) => {
              const isExpanded = expanded === entry.id;
              const date = new Date(entry.receivedAt);
              const dateStr = date.toLocaleString('en-US', {
                month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit',
              });
              const pushedCount = Object.keys(entry.pushed).length;
              const accentColor =
                entry.backlogItems.length >= 5
                  ? 'var(--green)'
                  : entry.backlogItems.length > 0
                    ? 'var(--amber)'
                    : 'var(--rule)';

              return (
                <div
                  key={entry.id}
                  style={{
                    borderBottom: idx < data.entries.length - 1 ? '1px solid var(--rule)' : 'none',
                    borderLeft: `4px solid ${accentColor}`,
                  }}
                >
                  {/* Row */}
                  <div className="flex items-start gap-4 px-4 py-3">
                    {/* Timestamp */}
                    <div className="shrink-0 hidden sm:block" style={{ minWidth: '100px' }}>
                      <span className="font-mono text-xs block" style={{ color: 'var(--muted)', lineHeight: '1.6' }}>
                        {dateStr}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className="font-mono text-xs px-1.5 py-0.5 uppercase tracking-wider"
                          style={{ border: '1px solid var(--rule)', color: 'var(--muted)' }}
                        >
                          {entry.model.split('/')[1] ?? entry.model}
                        </span>
                        <span
                          className="font-mono text-xs px-1.5 py-0.5 uppercase tracking-wider"
                          style={{ border: '1px solid var(--rule)', color: 'var(--muted)' }}
                        >
                          {entry.source}
                        </span>
                        <span className="font-bold text-sm" style={{ color: 'var(--ink)' }}>
                          {entry.backlogItems.length} item{entry.backlogItems.length !== 1 ? 's' : ''}
                        </span>
                        {pushedCount > 0 && (
                          <span
                            className="font-mono text-xs px-1.5 py-0.5"
                            style={{
                              border: '1px solid var(--green)',
                              color: 'var(--green)',
                              background: 'var(--green-bg)',
                            }}
                          >
                            {pushedCount} pushed
                          </span>
                        )}
                      </div>
                      <p
                        className="text-xs"
                        style={{ color: 'var(--muted)', lineHeight: '1.5', maxWidth: '560px' }}
                      >
                        {entry.feedbackSnippet}
                        {entry.feedbackSnippet.length >= 200 ? '…' : ''}
                      </p>
                      {entry.summary && (
                        <p
                          className="text-xs mt-1 italic"
                          style={{ color: 'var(--muted)', maxWidth: '560px', lineHeight: '1.5' }}
                        >
                          {entry.summary}
                        </p>
                      )}
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setExpanded(isExpanded ? null : entry.id)}
                        className="font-mono text-xs px-2 py-1 hidden sm:block"
                        style={{
                          border: '1px solid var(--rule)',
                          color: 'var(--muted)',
                          background: 'transparent',
                          cursor: 'pointer',
                        }}
                      >
                        {isExpanded ? 'Close ▲' : 'Items ▼'}
                      </button>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        disabled={deleting === entry.id}
                        className="font-mono text-xs px-2 py-1"
                        style={{
                          border: '1px solid var(--rule)',
                          color: 'var(--muted)',
                          background: 'transparent',
                          cursor: 'pointer',
                          opacity: deleting === entry.id ? 0.4 : 1,
                        }}
                        title="Delete entry"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Expanded backlog items */}
                  {isExpanded && (
                    <div
                      className="px-4 pb-5 pt-3"
                      style={{ background: 'var(--cream)', borderTop: '1px solid var(--rule)' }}
                    >
                      {data.configuredDestinations.length === 0 && (
                        <div
                          className="mb-4 px-3 py-2 font-mono text-xs"
                          style={{ border: '1px solid var(--amber)', color: 'var(--amber)', background: 'var(--paper)' }}
                        >
                          No push destinations configured. Add credentials to{' '}
                          <strong>.env.local</strong> and restart the server.
                        </div>
                      )}

                      <div className="space-y-3">
                        {entry.backlogItems.map(item => (
                          <div
                            key={item.id}
                            className="p-3"
                            style={{ background: 'var(--paper)', border: '1px solid var(--rule)' }}
                          >
                            {/* Item header */}
                            <div className="flex items-start gap-3">
                              <span
                                className="font-black text-xs w-7 h-7 flex items-center justify-center shrink-0"
                                style={{
                                  background: TYPE_COLOR[item.type] ?? 'var(--ink)',
                                  color: '#fff',
                                  fontSize: '0.7rem',
                                  minWidth: '1.75rem',
                                }}
                              >
                                {TYPE_MONOGRAM[item.type] ?? '?'}
                              </span>

                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span className="font-bold text-sm" style={{ color: 'var(--ink)' }}>
                                    {item.title}
                                  </span>
                                  <span
                                    className="font-mono text-xs px-1 py-0.5"
                                    style={{
                                      border: `1px solid ${PRIORITY_COLOR[item.priority] ?? 'var(--rule)'}`,
                                      color: PRIORITY_COLOR[item.priority] ?? 'var(--muted)',
                                    }}
                                  >
                                    {item.priority}
                                  </span>
                                  <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
                                    {item.storyPoints}pt
                                  </span>
                                  {item.tags.map(t => (
                                    <span
                                      key={t}
                                      className="font-mono text-xs"
                                      style={{ color: 'var(--muted)' }}
                                    >
                                      #{t}
                                    </span>
                                  ))}
                                </div>
                                <p className="text-xs" style={{ color: 'var(--muted)', lineHeight: '1.5' }}>
                                  {item.userStory}
                                </p>
                              </div>
                            </div>

                            {/* Push actions */}
                            {data.configuredDestinations.length > 0 && (
                              <div
                                className="flex flex-wrap items-center gap-2 mt-3 pt-3"
                                style={{ borderTop: '1px solid var(--rule)' }}
                              >
                                <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
                                  Push →
                                </span>
                                {data.configuredDestinations.map(dest => {
                                  const pushKey = `${entry.id}:${item.id}:${dest}`;
                                  const isPushing = pushing === pushKey;
                                  const ref = getPushRef(entry, item.id, dest);

                                  if (ref) {
                                    return (
                                      <a
                                        key={dest}
                                        href={ref !== 'sent' ? ref : undefined}
                                        target={ref !== 'sent' ? '_blank' : undefined}
                                        rel="noopener noreferrer"
                                        className="font-mono text-xs px-2 py-0.5"
                                        style={{
                                          border: '1px solid var(--green)',
                                          color: 'var(--green)',
                                          textDecoration: ref !== 'sent' ? 'underline' : 'none',
                                          cursor: ref !== 'sent' ? 'pointer' : 'default',
                                        }}
                                      >
                                        ✓ {DEST_LABELS[dest]}
                                      </a>
                                    );
                                  }

                                  return (
                                    <button
                                      key={dest}
                                      onClick={() => handlePush(entry.id, item, dest)}
                                      disabled={isPushing}
                                      className="font-mono text-xs px-2 py-0.5"
                                      style={{
                                        border: '1px solid var(--ink)',
                                        color: 'var(--ink)',
                                        background: 'transparent',
                                        cursor: isPushing ? 'wait' : 'pointer',
                                        opacity: isPushing ? 0.5 : 1,
                                      }}
                                    >
                                      {isPushing ? '…' : DEST_LABELS[dest]}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Destinations setup guide */}
        {!loading && data.configuredDestinations.length === 0 && (
          <div
            className="mt-6 p-5"
            style={{ border: '1.5px solid var(--rule)', background: 'var(--cream)' }}
          >
            <p
              className="font-mono text-xs uppercase tracking-widest mb-2"
              style={{ color: 'var(--muted)' }}
            >
              Enable Push Destinations
            </p>
            <p className="text-xs mb-4" style={{ color: 'var(--muted)', lineHeight: '1.7' }}>
              Add these to <code style={{ color: 'var(--ink)' }}>.env.local</code> and restart
              the server. Only configure the destinations you need.
            </p>
            <pre
              className="font-mono text-xs overflow-x-auto px-4 py-4"
              style={{
                background: 'var(--paper)',
                border: '1px solid var(--rule)',
                color: 'var(--ink)',
                lineHeight: '2',
              }}
            >{`# GitHub Issues
GITHUB_TOKEN=ghp_...
GITHUB_OWNER=your-org
GITHUB_REPO=your-repo

# Linear
LINEAR_API_KEY=lin_api_...
LINEAR_TEAM_ID=TEAM_ID

# Jira
JIRA_BASE_URL=https://your-org.atlassian.net
JIRA_EMAIL=you@company.com
JIRA_API_TOKEN=...
JIRA_PROJECT_KEY=PROJ

# Slack (incoming webhook)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...`}</pre>
          </div>
        )}
      </div>
    </>
  );
}
