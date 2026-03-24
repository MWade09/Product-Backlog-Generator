'use client';

import { useState } from 'react';

interface Stats {
  generations: number;
  itemsGenerated: number;
  models: Record<string, number>;
  lastRun: string | null;
}

interface IntegrationState {
  enabled: boolean;
}

const INTEGRATIONS = [
  {
    id: 'zendesk',
    name: 'Zendesk',
    category: 'Support',
    icon: 'Z',
    color: '#03363D',
    description: 'Convert support ticket threads into backlog items via webhook trigger.',
    steps: [
      'Go to Admin Center → Triggers → Create Trigger',
      'Set condition: Ticket is Created (or Updated)',
      'Add action: Notify by Webhook → POST to your /api/ingest URL',
      'Set Header: x-api-key = [your FEEDBACKFORGE_API_KEY]',
      'Set Body: { "feedback": "{{ticket.description}}" }',
    ],
  },
  {
    id: 'intercom',
    name: 'Intercom',
    category: 'Messaging',
    icon: 'I',
    color: '#1F8DF1',
    description: 'Pull conversation themes from Intercom into your product backlog.',
    steps: [
      'Go to Settings → Developers → Webhooks → Add webhook',
      'Payload URL: your /api/ingest endpoint',
      'Subscribe to: conversation.user.created topic',
      'Add request header: x-api-key = [your FEEDBACKFORGE_API_KEY]',
    ],
  },
  {
    id: 'typeform',
    name: 'Typeform',
    category: 'Surveys',
    icon: 'T',
    color: '#262627',
    description: 'Turn survey responses into prioritized backlog items on submission.',
    steps: [
      'Open your Typeform → Connect tab → Webhooks',
      'Add a new webhook pointing to your /api/ingest URL',
      'Use Zapier or Make to map Typeform answer fields to the "feedback" key',
      'Set the x-api-key header in your middleware',
    ],
  },
  {
    id: 'zapier',
    name: 'Zapier',
    category: 'Automation',
    icon: '⚡',
    color: '#FF4F00',
    description: 'Connect FeedbackForge to 7,000+ apps via Zapier webhooks.',
    steps: [
      'Create a new Zap → choose your trigger app (Gmail, Slack, Typeform…)',
      'Add action: Webhooks by Zapier → POST',
      'URL: your /api/ingest endpoint',
      'Headers: x-api-key → [your key], Content-Type → application/json',
      'Body (JSON): { "feedback": "{{trigger data}}" }',
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Team',
    icon: 'S',
    color: '#4A154B',
    description: 'Forward channel messages or threads to generate backlog items.',
    steps: [
      'Create a Slack App at api.slack.com/apps → Enable Event Subscriptions',
      'Set Request URL: your /api/ingest endpoint',
      'Subscribe to: message.channels events',
      'Collect and batch messages, then POST to FeedbackForge periodically',
    ],
  },
  {
    id: 'github',
    name: 'GitHub Issues',
    category: 'Dev',
    icon: 'G',
    color: '#24292F',
    description: 'Analyze GitHub issue comments and convert themes to backlog items.',
    steps: [
      'Go to your repo → Settings → Webhooks → Add webhook',
      'Payload URL: your /api/ingest endpoint',
      'Content type: application/json',
      'Secret: your FEEDBACKFORGE_API_KEY (passed as x-api-key via middleware)',
      'Trigger on: issue_comment events',
    ],
  },
  {
    id: 'jira',
    name: 'Jira',
    category: 'Project',
    icon: 'J',
    color: '#0052CC',
    description: 'Import Jira issue descriptions and comments as raw feedback to analyze.',
    steps: [
      'Go to Project Settings → Automation → Create rule',
      'Trigger: Issue created / Issue updated',
      'Action: Send web request → POST to your /api/ingest endpoint',
      'Headers: x-api-key → [your key], Content-Type → application/json',
      'Body: { "feedback": "{{issue.description}}" }',
    ],
  },
  {
    id: 'webhook',
    name: 'Custom Webhook',
    category: 'Custom',
    icon: '⇄',
    color: '#555555',
    description: 'POST feedback from any source directly to the REST API endpoint.',
    steps: [
      'POST to /api/ingest with Content-Type: application/json',
      'Include header: x-api-key → [your FEEDBACKFORGE_API_KEY]',
      'Body: { "feedback": "your raw text", "model": "anthropic/claude-opus-4" }',
      'Response: 200 JSON with summary + backlogItems array',
    ],
  },
];

const MODELS = [
  { id: 'anthropic/claude-opus-4',       label: 'Claude Opus 4',       note: 'Best quality' },
  { id: 'anthropic/claude-sonnet-4-5',   label: 'Claude Sonnet 4.5',   note: 'Fast + smart' },
  { id: 'google/gemini-2.5-pro',         label: 'Gemini 2.5 Pro',      note: '' },
  { id: 'google/gemini-2.0-flash-001',   label: 'Gemini 2.0 Flash',    note: 'Cheapest' },
  { id: 'deepseek/deepseek-r1',          label: 'DeepSeek R1',         note: 'Reasoning' },
  { id: 'meta-llama/llama-4-maverick',   label: 'Llama 4 Maverick',    note: '' },
  { id: 'mistralai/mistral-large-2411',  label: 'Mistral Large',       note: '' },
  { id: 'qwen/qwen3-235b-a22b',          label: 'Qwen3 235B',          note: '' },
  { id: 'openai/gpt-4.1',                label: 'GPT-4.1',             note: '' },
];

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>(() => {
    try {
      const s = typeof window !== 'undefined' ? localStorage.getItem('ff-stats') : null;
      if (s) return JSON.parse(s) as Stats;
    } catch {}
    return { generations: 0, itemsGenerated: 0, models: {}, lastRun: null };
  });
  const [integrations, setIntegrations] = useState<Record<string, IntegrationState>>(() => {
    try {
      const i = typeof window !== 'undefined' ? localStorage.getItem('ff-integrations') : null;
      if (i) return JSON.parse(i) as Record<string, IntegrationState>;
    } catch {}
    return {};
  });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [defaultModel, setDefaultModel] = useState<string>(() => {
    try {
      const m = typeof window !== 'undefined' ? localStorage.getItem('ff-default-model') : null;
      if (m) return m;
    } catch {}
    return MODELS[0].id;
  });
  const [copied, setCopied] = useState<string | null>(null);

  const toggleIntegration = (id: string) => {
    setIntegrations((prev) => {
      const next = { ...prev, [id]: { enabled: !prev[id]?.enabled } };
      localStorage.setItem('ff-integrations', JSON.stringify(next));
      return next;
    });
  };

  const saveDefaultModel = (model: string) => {
    setDefaultModel(model);
    localStorage.setItem('ff-default-model', model);
  };

  const copyText = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const resetStats = () => {
    const reset: Stats = { generations: 0, itemsGenerated: 0, models: {}, lastRun: null };
    setStats(reset);
    localStorage.setItem('ff-stats', JSON.stringify(reset));
  };

  const activeCount = Object.values(integrations).filter((i) => i.enabled).length;
  const topModel = Object.entries(stats.models).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topModelLabel = MODELS.find((m) => m.id === topModel)?.label ?? '—';
  const totalModelUses = Object.values(stats.models).reduce((s, v) => s + v, 0);

  const ingestUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/ingest`
      : '/api/ingest';

  const curlExample = `curl -X POST ${ingestUrl} \\
  -H "x-api-key: YOUR_FEEDBACKFORGE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"feedback":"App crashes on checkout","model":"anthropic/claude-opus-4"}'`;

  return (
    <>
      {/* ── Page title ── */}
      <div style={{ borderBottom: '1.5px solid var(--rule)', background: 'var(--cream)' }}>
        <div className="max-w-7xl mx-auto px-6 py-10">
          <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
            System Dashboard
          </p>
          <h1
            className="font-black leading-none"
            style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', letterSpacing: '-0.04em' }}
          >
            Integrations &amp;<br />
            <span style={{ color: 'var(--red)' }}>Configuration</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--muted)', maxWidth: '480px' }}>
            Connect external tools, manage your API key, track usage, and set model preferences.
            All settings are stored locally in your browser.
          </p>
        </div>
      </div>

      {/* ── Stats bar ── */}
      <div style={{ borderBottom: '2.5px solid var(--ink)', background: 'var(--paper)' }}>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            {[
              { label: 'Analyses Run',        value: stats.generations.toString(),     color: 'var(--ink)' },
              { label: 'Items Generated',     value: stats.itemsGenerated.toString(),  color: 'var(--ink)' },
              {
                label: 'Integrations Active',
                value: activeCount.toString(),
                color: activeCount > 0 ? 'var(--green)' : 'var(--rule)',
              },
              {
                label: 'Top Model',
                value: topModelLabel.split(' ').slice(0, 2).join(' '),
                color: 'var(--ink)',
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ──────── LEFT: Integrations ──────── */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black text-lg" style={{ letterSpacing: '-0.03em' }}>
                Integrations
              </h2>
              <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
                {activeCount} of {INTEGRATIONS.length} active
              </span>
            </div>

            <div style={{ border: '2.5px solid var(--ink)' }}>
              {INTEGRATIONS.map((intg, idx) => {
                const state = integrations[intg.id];
                const isEnabled = state?.enabled ?? false;
                const isExpanded = expanded === intg.id;

                return (
                  <div
                    key={intg.id}
                    style={{
                      borderBottom: idx < INTEGRATIONS.length - 1 ? '1px solid var(--rule)' : 'none',
                      borderLeft: `4px solid ${isEnabled ? 'var(--green)' : 'var(--rule)'}`,
                    }}
                  >
                    {/* Row */}
                    <div className="flex items-center gap-4 px-4 py-3">
                      {/* Icon */}
                      <span
                        className="font-black text-xs w-8 h-8 flex items-center justify-center shrink-0 select-none"
                        style={{ background: intg.color, color: '#fff', fontSize: '0.75rem', minWidth: '2rem' }}
                      >
                        {intg.icon}
                      </span>

                      {/* Name + desc */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm" style={{ color: 'var(--ink)' }}>
                            {intg.name}
                          </span>
                          <span
                            className="font-mono text-xs px-1.5 py-0.5 uppercase tracking-wider"
                            style={{ border: '1px solid var(--rule)', color: 'var(--muted)' }}
                          >
                            {intg.category}
                          </span>
                          {isEnabled && (
                            <span
                              className="font-mono text-xs px-1.5 py-0.5 uppercase tracking-wider"
                              style={{ background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid var(--green)' }}
                            >
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--muted)' }}>
                          {intg.description}
                        </p>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setExpanded(isExpanded ? null : intg.id)}
                          className="font-mono text-xs px-2 py-1 hidden sm:block"
                          style={{ border: '1px solid var(--rule)', color: 'var(--muted)', background: 'transparent', cursor: 'pointer' }}
                        >
                          {isExpanded ? 'Close ▲' : 'Setup ▼'}
                        </button>
                        <button
                          onClick={() => toggleIntegration(intg.id)}
                          className="font-mono text-xs px-3 py-1"
                          style={
                            isEnabled
                              ? { background: 'var(--ink)', color: 'var(--paper)', border: '1px solid var(--ink)', cursor: 'pointer' }
                              : { background: 'transparent', color: 'var(--ink)', border: '1px solid var(--ink)', cursor: 'pointer' }
                          }
                        >
                          {isEnabled ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </div>

                    {/* Expanded setup guide */}
                    {isExpanded && (
                      <div
                        className="px-5 pb-5 pt-3"
                        style={{ background: 'var(--cream)', borderTop: '1px solid var(--rule)' }}
                      >
                        <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
                          Setup Guide
                        </p>
                        <ol className="space-y-2 mb-4">
                          {intg.steps.map((step, i) => (
                            <li key={i} className="flex gap-3 text-xs">
                              <span
                                className="font-mono font-bold shrink-0"
                                style={{ color: 'var(--red)', minWidth: '18px', lineHeight: '1.6' }}
                              >
                                {i + 1}.
                              </span>
                              <span style={{ color: 'var(--ink)', lineHeight: '1.6' }}>{step}</span>
                            </li>
                          ))}
                        </ol>

                        {/* Ingest URL copy */}
                        <div className="flex items-center gap-2 mt-3">
                          <code
                            className="flex-1 font-mono text-xs px-3 py-2 truncate"
                            style={{ background: 'var(--paper)', border: '1px solid var(--rule)', color: 'var(--muted)' }}
                          >
                            POST {ingestUrl}
                          </code>
                          <button
                            onClick={() => copyText(ingestUrl, `url-${intg.id}`)}
                            className="font-mono text-xs px-3 py-2 shrink-0"
                            style={{
                              border: '1px solid var(--ink)',
                              background: copied === `url-${intg.id}` ? 'var(--ink)' : 'transparent',
                              color: copied === `url-${intg.id}` ? 'var(--paper)' : 'var(--ink)',
                              cursor: 'pointer',
                            }}
                          >
                            {copied === `url-${intg.id}` ? 'Copied!' : 'Copy URL'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ──────── RIGHT: Sidebar ──────── */}
          <div className="space-y-6">

            {/* API Configuration */}
            <div style={{ border: '2.5px solid var(--ink)' }}>
              <div
                className="px-4 py-3"
                style={{ borderBottom: '2px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)' }}
              >
                <span className="font-mono text-xs uppercase tracking-widest">API Configuration</span>
              </div>

              <div className="p-4 space-y-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--muted)' }}>
                    Ingest Endpoint
                  </p>
                  <div className="flex gap-2">
                    <code
                      className="flex-1 font-mono text-xs px-2 py-1.5 truncate"
                      style={{ background: 'var(--cream)', border: '1px solid var(--rule)', color: 'var(--ink)' }}
                    >
                      POST /api/ingest
                    </code>
                    <button
                      onClick={() => copyText(ingestUrl, 'ingest-url')}
                      className="font-mono text-xs px-2 py-1.5 shrink-0"
                      style={{
                        border: '1px solid var(--ink)',
                        background: copied === 'ingest-url' ? 'var(--ink)' : 'transparent',
                        color: copied === 'ingest-url' ? 'var(--paper)' : 'var(--ink)',
                        cursor: 'pointer',
                      }}
                    >
                      {copied === 'ingest-url' ? '✓' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--muted)' }}>
                    Auth Header
                  </p>
                  <code
                    className="block font-mono text-xs px-2 py-1.5"
                    style={{ background: 'var(--cream)', border: '1px solid var(--rule)', color: 'var(--ink)' }}
                  >
                    x-api-key: [FEEDBACKFORGE_API_KEY]
                  </code>
                </div>

                <div>
                  <p className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--muted)' }}>
                    Request Body
                  </p>
                  <pre
                    className="font-mono text-xs px-2 py-2"
                    style={{ background: 'var(--cream)', border: '1px solid var(--rule)', color: 'var(--ink)', overflowX: 'auto' }}
                  >{`{
  "feedback": "string",
  "model": "optional"
}`}</pre>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
                      cURL Example
                    </p>
                    <button
                      onClick={() => copyText(curlExample, 'curl')}
                      className="font-mono text-xs px-2 py-0.5"
                      style={{
                        border: '1px solid var(--rule)',
                        color: copied === 'curl' ? 'var(--paper)' : 'var(--muted)',
                        background: copied === 'curl' ? 'var(--ink)' : 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      {copied === 'curl' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <pre
                    className="font-mono text-xs px-2 py-2"
                    style={{
                      background: 'var(--cream)',
                      border: '1px solid var(--rule)',
                      color: 'var(--ink)',
                      overflowX: 'auto',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-all',
                      lineHeight: '1.6',
                    }}
                  >{curlExample}</pre>
                </div>

                <div style={{ borderTop: '1px solid var(--rule)', paddingTop: '12px' }}>
                  <p className="font-mono text-xs" style={{ color: 'var(--muted)', lineHeight: '1.7' }}>
                    Set <span style={{ color: 'var(--ink)' }}>OPENROUTER_API_KEY</span> and{' '}
                    <span style={{ color: 'var(--ink)' }}>FEEDBACKFORGE_API_KEY</span> in{' '}
                    <span style={{ color: 'var(--ink)' }}>.env.local</span>.
                  </p>
                </div>
              </div>
            </div>

            {/* Model Preferences */}
            <div style={{ border: '2.5px solid var(--ink)' }}>
              <div
                className="px-4 py-3"
                style={{ borderBottom: '2px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)' }}
              >
                <span className="font-mono text-xs uppercase tracking-widest">Model Preferences</span>
              </div>

              <div className="p-4 space-y-4">
                <div>
                  <label
                    className="font-mono text-xs uppercase tracking-widest block mb-2"
                    style={{ color: 'var(--muted)' }}
                  >
                    Default Model
                  </label>
                  <div className="relative">
                    <select
                      value={defaultModel}
                      onChange={(e) => saveDefaultModel(e.target.value)}
                      className="w-full font-mono text-xs px-3 py-2 focus:outline-none appearance-none"
                      style={{
                        background: 'var(--paper)',
                        color: 'var(--ink)',
                        border: '1.5px solid var(--ink)',
                        paddingRight: '28px',
                      }}
                    >
                      {MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}{m.note ? `  [${m.note}]` : ''}
                        </option>
                      ))}
                    </select>
                    <span
                      className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none font-mono text-xs"
                      style={{ color: 'var(--muted)' }}
                    >
                      ▾
                    </span>
                  </div>
                  <p className="font-mono text-xs mt-2" style={{ color: 'var(--muted)' }}>
                    Saved to browser. Override per-request in the generator.
                  </p>
                </div>

                {/* Usage breakdown */}
                {totalModelUses > 0 && (
                  <div style={{ borderTop: '1px solid var(--rule)', paddingTop: '12px' }}>
                    <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
                      Usage Breakdown
                    </p>
                    {Object.entries(stats.models)
                      .sort((a, b) => b[1] - a[1])
                      .map(([modelId, count]) => {
                        const label = MODELS.find((m) => m.id === modelId)?.label ?? modelId.split('/')[1];
                        const pct = Math.round((count / totalModelUses) * 100);
                        return (
                          <div key={modelId} className="mb-3">
                            <div className="flex justify-between font-mono text-xs mb-1">
                              <span style={{ color: 'var(--ink)' }}>{label}</span>
                              <span style={{ color: 'var(--muted)' }}>{count}× ({pct}%)</span>
                            </div>
                            <div style={{ height: '2px', background: 'var(--rule)' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: 'var(--ink)', transition: 'width 0.4s ease' }} />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>

            {/* Session history */}
            <div style={{ border: '1.5px solid var(--rule)', padding: '16px' }}>
              <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--muted)' }}>
                Session
              </p>
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-xs">
                  <span style={{ color: 'var(--muted)' }}>Last run</span>
                  <span style={{ color: 'var(--ink)' }}>
                    {stats.lastRun
                      ? new Date(stats.lastRun).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between font-mono text-xs">
                  <span style={{ color: 'var(--muted)' }}>Avg items/run</span>
                  <span style={{ color: 'var(--ink)' }}>
                    {stats.generations > 0 ? (stats.itemsGenerated / stats.generations).toFixed(1) : '—'}
                  </span>
                </div>
                <div className="flex justify-between font-mono text-xs">
                  <span style={{ color: 'var(--muted)' }}>Top model</span>
                  <span style={{ color: 'var(--ink)' }}>{topModelLabel}</span>
                </div>
              </div>
              {stats.generations > 0 && (
                <button
                  onClick={resetStats}
                  className="font-mono text-xs mt-4"
                  style={{ color: 'var(--muted)', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  Reset all stats
                </button>
              )}
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
