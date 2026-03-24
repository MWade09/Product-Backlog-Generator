'use client';

import { useState } from 'react';
import BacklogList from '@/components/BacklogList';
import ExportButtons from '@/components/ExportButtons';
import { BacklogItem } from '@/types/backlog';

const EXAMPLE_FEEDBACK = `1. The onboarding is too complicated — I had no idea what to do after signing up. Took me 30 mins to figure it out.

2. Please add a dark mode! My eyes are burning at night.

3. The mobile app crashes every time I try to upload a file larger than 5MB. This is a critical bug that blocks my whole workflow.

4. I'd love to be able to export my data to CSV so I can do my own analysis in Excel.

5. The search doesn't work well — it doesn't find things unless I type the exact word. Fuzzy search would be amazing.

6. Can you integrate with Slack? I want to get notifications there instead of emails.

7. The dashboard loads really slowly. Sometimes it takes 8-10 seconds. My old tool was instant.`;

export default function Home() {
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ items: BacklogItem[]; summary: string } | null>(null);
  const [charCount, setCharCount] = useState(0);

  const handleFeedbackChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFeedback(e.target.value);
    setCharCount(e.target.value.length);
  };

  const loadExample = () => {
    setFeedback(EXAMPLE_FEEDBACK);
    setCharCount(EXAMPLE_FEEDBACK.length);
    setError(null);
  };

  const clearAll = () => {
    setFeedback('');
    setCharCount(0);
    setResult(null);
    setError(null);
  };

  const generate = async () => {
    if (!feedback.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
        return;
      }
      setResult({ items: data.backlogItems, summary: data.summary });
    } catch {
      setError('Failed to connect to the AI service. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-sm font-bold shadow-lg">
              ⚡
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-100 leading-none">FeedbackForge</h1>
              <p className="text-[11px] text-slate-500 leading-none mt-0.5">AI Product Backlog Generator</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a href="https://blackbox.ai" target="_blank" rel="noopener noreferrer" className="text-xs text-slate-400 hover:text-slate-200 transition-colors hidden sm:block">
              Built with Blackbox AI
            </a>
            <a href="https://github.com/Blackboxapp" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.929.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
              </svg>
              GitHub
            </a>
          </div>
        </div>
      </header>

      <section className="border-b border-slate-800/60 bg-gradient-to-b from-slate-900 to-slate-950 py-12 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-medium mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
            Powered by GPT-4o
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Turn customer feedback into{' '}
            <span className="gradient-text">product-ready backlog</span>
          </h2>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
            Paste raw customer feedback from support tickets, reviews, surveys, or user interviews and
            instantly get structured user stories, acceptance criteria, priorities, and story point estimates.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="feedback" className="block text-sm font-semibold text-slate-200">
                Customer Feedback
              </label>
              <div className="flex items-center gap-2">
                <button onClick={loadExample} className="text-xs text-violet-400 hover:text-violet-300 transition-colors underline underline-offset-2">
                  Load example
                </button>
                {feedback && (
                  <button onClick={clearAll} className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="relative">
              <textarea
                id="feedback"
                value={feedback}
                onChange={handleFeedbackChange}
                placeholder={"Paste customer feedback here...\n\nYou can include:\n\u2022 Support tickets\n\u2022 App store reviews\n\u2022 Survey responses\n\u2022 User interview notes\n\u2022 Forum posts"}
                rows={18}
                maxLength={20000}
                className="w-full resize-none rounded-xl bg-slate-900 border border-slate-700 text-slate-200 placeholder-slate-600 p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all"
              />
              <div className="absolute bottom-3 right-3 text-xs text-slate-600">
                {charCount.toLocaleString()} / 20,000
              </div>
            </div>

            <div className="rounded-lg bg-slate-900/50 border border-slate-800 p-4 text-xs text-slate-500 space-y-1">
              <p className="font-medium text-slate-400 mb-2">Tips for best results:</p>
              <p>• Include multiple pieces of feedback at once for richer analysis</p>
              <p>• Raw, authentic feedback works better than paraphrasing</p>
              <p>• Mix different sources: reviews, tickets, interviews</p>
            </div>

            <button
              onClick={generate}
              disabled={!feedback.trim() || loading}
              className="w-full py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Generating backlog...
                </>
              ) : (
                <><span>⚡</span> Generate Product Backlog</>
              )}
            </button>

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-sm text-red-300 flex items-start gap-2">
                <span className="mt-0.5">⚠</span>
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between min-h-[28px]">
              <span className="text-sm font-semibold text-slate-200">
                {result ? `Backlog Items (${result.items.length})` : 'Generated Backlog'}
              </span>
              {result && <ExportButtons items={result.items} summary={result.summary} />}
            </div>

            {!result && !loading && (
              <div className="rounded-xl bg-slate-900 border border-slate-800 border-dashed h-[500px] flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-3xl mb-4">📋</div>
                <p className="text-slate-300 font-medium mb-2">Your backlog will appear here</p>
                <p className="text-slate-500 text-sm max-w-xs">
                  Paste customer feedback on the left and click Generate to transform it into structured backlog items.
                </p>
              </div>
            )}

            {loading && (
              <div className="rounded-xl bg-slate-900 border border-slate-800 h-[500px] flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 animate-spin text-violet-400" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                </div>
                <p className="text-slate-300 font-medium mb-2">Analyzing feedback...</p>
                <p className="text-slate-500 text-sm">AI is identifying themes and generating backlog items</p>
              </div>
            )}

            {result && <BacklogList items={result.items} summary={result.summary} />}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-800 py-6 px-4 sm:px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>FeedbackForge &mdash; Built with <a href="https://blackbox.ai" className="text-violet-400 hover:text-violet-300 transition-colors">Blackbox AI</a></p>
          <p>Open source &middot; Free to use &middot; No account required</p>
        </div>
      </footer>
    </div>
  );
}