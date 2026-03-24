# FeedbackForge — AI Product Backlog Generator

> A micro-SaaS that turns raw customer feedback into product-ready backlog items automatically — and pushes them straight to your project tools.

Built with [Blackbox AI](https://blackbox.ai)

---

## What it does

Paste (or automatically ingest) raw customer feedback — support tickets, app store reviews, survey responses, user interviews — and FeedbackForge uses your choice of LLM to generate structured, product-ready backlog items:

| Field | Description |
|---|---|
| **Title** | Concise, action-oriented (≤ 10 words) |
| **Type** | Feature / Bug / Enhancement / Research |
| **Priority** | Critical / High / Medium / Low |
| **User Story** | *As a [user], I want [goal] so that [benefit]* |
| **Acceptance Criteria** | 3–5 specific, testable criteria |
| **Story Points** | Fibonacci estimate — 1, 2, 3, 5, 8, 13 |
| **Tags** | UX, Performance, Mobile, Billing, API… |
| **Source Quote** | The exact feedback that inspired the item |

### Export: Markdown · CSV · JSON · Copy All

---

## Pages

| Page | Path | Purpose |
|---|---|---|
| Generator | `/` | Paste feedback, pick model, generate backlog instantly |
| Dashboard | `/dashboard` | Manage integrations, API key docs, model preferences, usage stats |
| Pipeline | `/pipeline` | Live feed of all auto-ingested results — review & push to your tools |

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| AI | 9 models via [OpenRouter](https://openrouter.ai) |
| Persistence | Local JSON file (`data/pipeline.json`) |
| Deployment | Vercel / any Node.js host |

### Supported models
Claude Opus 4 · Claude Sonnet 4.5 · Gemini 2.5 Pro · Gemini 2.0 Flash · DeepSeek R1 · Llama 4 Maverick · Mistral Large · Qwen3 235B · GPT-4.1

---

## Getting Started

### Prerequisites
- Node.js 18.17+
- [OpenRouter API key](https://openrouter.ai/keys)

### Installation

```bash
git clone https://github.com/your-org/feedbackforge.git
cd feedbackforge/app
npm install
cp .env.example .env.local   # fill in your keys (see below)
npm run dev
```

Open http://localhost:3000

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values you need.

```env
# Required
OPENROUTER_API_KEY=sk-or-...        # get at openrouter.ai/keys
FEEDBACKFORGE_API_KEY=your-secret   # any secret string — protects /api/ingest

# Push destinations (Pipeline page) — only set what you use
GITHUB_TOKEN=ghp_...
GITHUB_OWNER=your-org
GITHUB_REPO=your-repo

LINEAR_API_KEY=lin_api_...
LINEAR_TEAM_ID=your-team-id

JIRA_BASE_URL=https://your-org.atlassian.net
JIRA_EMAIL=you@company.com
JIRA_API_TOKEN=...
JIRA_PROJECT_KEY=PROJ

SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
```

---

## API Endpoints

### `POST /api/generate`
Generate a backlog from feedback (no auth — powers the UI).

```json
{ "feedback": "string (10–20,000 chars)", "model": "optional model id" }
```

### `POST /api/ingest`
Secured webhook endpoint — **requires `x-api-key` header**.
Results are processed by the AI and automatically saved to the Pipeline.

```bash
curl -X POST https://your-domain.com/api/ingest \
  -H "x-api-key: YOUR_FEEDBACKFORGE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"feedback":"App crashes on checkout","source":"zendesk","model":"anthropic/claude-opus-4"}'
```

**Response:**
```json
{
  "summary": "...",
  "backlogItems": [{ "id": "feat-001", "title": "...", "..." : "..." }]
}
```

### `GET /api/pipeline`
Returns all stored pipeline entries and which push destinations are configured.

### `DELETE /api/pipeline?id=<entryId>`
Deletes a pipeline entry.

### `POST /api/push`
Pushes a single backlog item to a destination tool.

```json
{ "entryId": "...", "itemId": "feat-001", "destination": "github" }
```

Supported destinations: `github` · `linear` · `jira` · `slack`

---

## Integrations

The Dashboard walks you through connecting any of these to `/api/ingest`:

**Zendesk** · **Intercom** · **Typeform** · **Zapier** · **Slack** · **GitHub Issues** · **Jira** · **Custom Webhook**

---

## Full Feedback Loop

```
Customer feedback (any source)
        │
        ▼
POST /api/ingest  ──► AI processes ──► Backlog items generated
                                              │
                                              ▼
                                    data/pipeline.json (persisted)
                                              │
                                              ▼
                                    /pipeline page — review items
                                              │
                              ┌───────────────┼───────────────┐
                              ▼               ▼               ▼
                        GitHub Issue    Linear Issue     Jira Ticket
                                        Slack Message
```

---

## Project Structure

```
app/
├── src/
│   ├── app/
│   │   ├── page.tsx                   # Generator UI
│   │   ├── dashboard/page.tsx         # Dashboard: integrations, config, stats
│   │   ├── pipeline/page.tsx          # Pipeline: live feed + push actions
│   │   └── api/
│   │       ├── generate/route.ts      # AI endpoint (no auth)
│   │       ├── ingest/route.ts        # Webhook endpoint (x-api-key auth)
│   │       ├── pipeline/route.ts      # Read / delete pipeline entries
│   │       └── push/route.ts          # Push items to external tools
│   ├── components/
│   │   ├── AppHeader.tsx
│   │   ├── BacklogCard.tsx
│   │   ├── BacklogList.tsx
│   │   ├── ExportButtons.tsx
│   │   └── ThemeProvider.tsx
│   ├── lib/
│   │   └── pipeline-store.ts          # JSON file persistence layer
│   └── types/
│       └── backlog.ts                 # TypeScript definitions
└── data/
    └── pipeline.json                  # Auto-created, gitignored
```

---

## Deployment

### Vercel (recommended)
1. Push to GitHub
2. Import the repo in Vercel — set **Root Directory** to `app`
3. Add all environment variables from `.env.example`
4. Deploy

> **Note:** The file-based pipeline store (`data/pipeline.json`) works on any persistent Node.js host. On serverless platforms like Vercel, consider replacing `pipeline-store.ts` with a database (e.g. Vercel KV, Neon, PlanetScale) for persistence across cold starts.

---

MIT License — Built with [Blackbox AI](https://blackbox.ai)
