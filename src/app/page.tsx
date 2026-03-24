'use client';

import { useState } from 'react';
import BacklogList from '@/components/BacklogList';
import ExportButtons from '@/components/ExportButtons';
import { BacklogItem } from '@/types/backlog';

const EXAMPLE_FEEDBACK = `Our checkout flow is broken on mobile Safari — users hit pay and nothing happens. This is killing conversions.

The reporting section is a nightmare to navigate. I have to click through 6 screens just to see last month's revenue. Every competing tool puts this front and center.

We need bulk CSV import for products. We have 3,000 SKUs to upload and doing them one by one is not viable.

Notifications are completely useless right now — I get pinged for everything and can't configure what matters. I've turned them all off, which means I miss critical alerts.

Your API docs have zero code examples. I spent 3 hours just trying to authenticate. At minimum, give me a curl example.

App takes 12+ seconds to load on first visit. My team refuses to use it because of this alone.`;

const MODELS = [
  { id: 'anthropic/claude-opus-4',        label: 'Claude Opus 4',        note: 'Best quality' },
  { id: 'anthropic/claude-sonnet-4-5',    label: 'Claude Sonnet 4.5',    note: 'Fast + smart' },
  { id: 'google/gemini-2.5-pro',          label: 'Gemini 2.5 Pro',       note: '' },
  { id: 'google/gemini-2.0-flash-001',    label: 'Gemini 2.0 Flash',     note: 'Cheapest' },
  { id: 'deepseek/deepseek-r1',           label: 'DeepSeek R1',          note: 'Reasoning' },
  { id: 'meta-llama/llama-4-maverick',    label: 'Llama 4 Maverick',     note: '' },
  { id: 'mistralai/mistral-large-2411',   label: 'Mistral Large',        note: '' },
  { id: 'qwen/qwen3-235b-a22b',           label: 'Qwen3 235B',           note: '' },
  { id: 'openai/gpt-4.1',                 label: 'GPT-4.1',              note: '' },
];

export default function Home() {
  const [feedback, setFeedback] = useState('');
  const [model, setModel] = useState(MODELS[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ items: BacklogItem[]; summary: string } | null>(null);

  const generate = async () => {
    if (!feedback.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback, model }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Something went wrong.'); return; }
      setResult({ items: data.backlogItems, summary: data.summary });
      try {
        const raw = localStorage.getItem('ff-stats');
        const s = raw ? JSON.parse(raw) : { generations: 0, itemsGenerated: 0, models: {}, lastRun: null };
        s.generations += 1;
        s.itemsGenerated += data.backlogItems.length;
        s.models[model] = (s.models[model] || 0) + 1;
        s.lastRun = new Date().toISOString();
        localStorage.setItem('ff-stats', JSON.stringify(s));
      } catch {}
    } catch {
      setError('Connection failed. Check your network.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* ────────────────────── MASTHEAD ────────────────────── */}
      <div style={{ borderBottom: '1.5px solid var(--rule)', background: 'var(--cream)' }}>
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-end">
            <div className="lg:col-span-2">
              <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
                {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                &nbsp;&mdash;&nbsp;Powered by OpenRouter
              </p>
              <h1
                className="font-black leading-none"
                style={{ fontSize: 'clamp(2rem, 5vw, 3.6rem)', letterSpacing: '-0.04em' }}
              >
                Raw feedback in.<br />
                <span style={{ color: 'var(--red)' }}>Backlog out.</span>
              </h1>
              <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--muted)', maxWidth: '460px' }}>
                Paste unstructured customer feedback from any source — support tickets, reviews, surveys, interviews.
                Choose your model. Get structured user stories, acceptance criteria, story points, and priorities.
              </p>
            </div>
            <div style={{ borderLeft: '2.5px solid var(--ink)', paddingLeft: '24px' }}>
              {['User Stories', 'Acceptance Criteria', 'Story Points', 'Priority Scoring', 'MD / CSV / JSON export', 'REST Integration API'].map((f) => (
                <div
                  key={f}
                  className="py-1.5 font-mono text-xs"
                  style={{ borderBottom: '1px solid var(--rule)', color: 'var(--ink)' }}
                >
                  <span style={{ color: 'var(--red)', marginRight: '8px' }}>■</span>{f}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ────────────────────── MAIN WORKSPACE ────────────────────── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        <div
          className="grid grid-cols-1 lg:grid-cols-2"
          style={{ border: '2.5px solid var(--ink)' }}
        >
          {/* ── LEFT: Input ── */}
          <div style={{ borderRight: '2.5px solid var(--ink)' }}>
            {/* Panel label */}
            <div
              className="flex items-center justify-between px-5 py-3"
              style={{ borderBottom: '2px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)' }}
            >
              <span className="font-mono text-xs uppercase tracking-widest">01 — Paste Feedback</span>
              <div className="flex gap-2">
                <button
                  onClick={() => { setFeedback(EXAMPLE_FEEDBACK); setError(null); }}
                  className="font-mono text-xs px-2 py-1"
                  style={{ border: '1px solid #555', color: '#aaa', background: 'transparent' }}
                >
                  Example
                </button>
                {feedback && (
                  <button
                    onClick={() => { setFeedback(''); setResult(null); setError(null); }}
                    className="font-mono text-xs px-2 py-1"
                    style={{ border: '1px solid #555', color: '#aaa', background: 'transparent' }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Textarea */}
            <div className="relative">
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder={
                  'Paste raw customer feedback here.\n\n' +
                  'Support tickets, app store reviews, survey\n' +
                  'responses, user interviews, forum posts…\n\n' +
                  'The messier and more authentic, the better.'
                }
                rows={16}
                maxLength={20000}
                className="w-full resize-none font-mono text-sm p-5 focus:outline-none"
                style={{
                  background: 'var(--paper)',
                  color: 'var(--ink)',
                  lineHeight: '1.75',
                  borderBottom: '1px solid var(--rule)',
                }}
              />
              <span
                className="absolute bottom-3 right-5 font-mono text-xs"
                style={{ color: 'var(--rule)' }}
              >
                {feedback.length.toLocaleString()} / 20,000
              </span>
            </div>

            {/* Model selector */}
            <div
              className="px-5 py-4"
              style={{ borderBottom: '1px solid var(--rule)' }}
            >
              <label
                className="font-mono text-xs uppercase tracking-widest block mb-2"
                style={{ color: 'var(--muted)' }}
              >
                Model (via OpenRouter)
              </label>
              <div className="relative">
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full font-mono text-sm px-3 py-2 focus:outline-none appearance-none"
                  style={{
                    background: 'var(--paper)',
                    color: 'var(--ink)',
                    border: '1.5px solid var(--ink)',
                    paddingRight: '32px',
                  }}
                >
                  {MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}{m.note ? `  [${m.note}]` : ''}
                    </option>
                  ))}
                </select>
                <span
                  className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none font-mono text-xs"
                  style={{ color: 'var(--muted)' }}
                >
                  ▾
                </span>
              </div>
            </div>

            {/* Generate */}
            <div className="px-5 py-4">
              <button
                onClick={generate}
                disabled={!feedback.trim() || loading}
                className="w-full py-4 font-black text-sm uppercase tracking-widest transition-colors"
                style={
                  !feedback.trim() || loading
                    ? { background: 'var(--cream)', color: 'var(--rule)', cursor: 'not-allowed', letterSpacing: '0.12em' }
                    : { background: 'var(--ink)', color: 'var(--paper)', letterSpacing: '0.12em' }
                }
              >
                {loading ? '■  Processing…' : 'Generate Backlog  →'}
              </button>
            </div>

            {/* Error */}
            {error && (
              <div
                className="mx-5 mb-5 px-4 py-3 font-mono text-xs"
                style={{
                  background: 'var(--red-bg)',
                  border: '1.5px solid var(--red)',
                  color: 'var(--red)',
                }}
              >
                ERROR: {error}
              </div>
            )}
          </div>

          {/* ── RIGHT: Output ── */}
          <div className="flex flex-col">
            {/* Panel label */}
            <div
              className="flex items-center justify-between px-5 py-3"
              style={{ borderBottom: '2px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)' }}
            >
              <span className="font-mono text-xs uppercase tracking-widest">
                02 — Backlog{result ? ` (${result.items.length} items)` : ''}
              </span>
              {result && <ExportButtons items={result.items} summary={result.summary} />}
            </div>

            {/* Empty */}
            {!result && !loading && (
              <div
                className="flex-1 flex flex-col items-center justify-center text-center p-12"
                style={{ minHeight: '420px' }}
              >
                <p
                  className="font-black select-none"
                  style={{ fontSize: '5rem', color: 'var(--rule)', letterSpacing: '-0.05em', lineHeight: 1 }}
                >
                  [ ]
                </p>
                <p className="font-mono text-xs uppercase tracking-widest mt-4" style={{ color: 'var(--rule)' }}>
                  Awaiting input
                </p>
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div
                className="flex-1 flex flex-col items-center justify-center text-center p-12"
                style={{ minHeight: '420px' }}
              >
                <p
                  className="font-black blink select-none"
                  style={{ fontSize: '4rem', color: 'var(--ink)', letterSpacing: '-0.05em', lineHeight: 1 }}
                >
                  ■
                </p>
                <p className="font-mono text-xs uppercase tracking-widest mt-4" style={{ color: 'var(--muted)' }}>
                  Analyzing…
                </p>
                <p className="font-mono text-xs mt-2" style={{ color: 'var(--rule)' }}>
                  {MODELS.find((m) => m.id === model)?.label}
                </p>
              </div>
            )}

            {/* Results */}
            {result && (
              <div className="overflow-y-auto" style={{ maxHeight: '82vh' }}>
                <BacklogList items={result.items} summary={result.summary} />
              </div>
            )}
          </div>
        </div>
      </main>

    </>
  );
}