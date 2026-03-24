# FeedbackForge — AI Product Backlog Generator

> A micro-SaaS that turns raw customer feedback into product-ready backlog items automatically.

Built with Blackbox AI (https://blackbox.ai)

---

## What it does

Paste any raw customer feedback (support tickets, app store reviews, survey responses, user interviews) and FeedbackForge uses GPT-4o to generate structured backlogs with:

- **Title** — concise, action-oriented
- **Type** — Feature / Bug / Enhancement / Research  
- **Priority** — Critical / High / Medium / Low
- **User Story** — properly formatted As a [user], I want [goal] so that [benefit]
- **Acceptance Criteria** — 3-5 specific, testable criteria
- **Story Points** — Fibonacci estimate (1, 2, 3, 5, 8, 13)
- **Tags** — UX, Performance, Mobile, etc.
- **Source Quote** — the exact feedback that inspired the item

### Export options: Markdown, CSV, JSON, Copy All

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| AI | OpenAI GPT-4o |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites
- Node.js 18.17+
- OpenAI API key (https://platform.openai.com/api-keys)

### Installation

\\ash
git clone https://github.com/your-org/feedbackforge.git
cd feedbackforge/app
npm install
cp .env.example .env.local   # add your OPENAI_API_KEY
npm run dev
\
Open http://localhost:3000

---

## Project Structure

\src/
  app/
    api/generate/route.ts   # AI endpoint (GPT-4o)
    page.tsx                # Main UI
  components/
    BacklogCard.tsx         # Individual item card
    BacklogList.tsx         # Summary + list
    ExportButtons.tsx       # Export to MD/CSV/JSON
  types/
    backlog.ts              # TypeScript definitions
\
---

## Deployment

Deploy to Vercel and add OPENAI_API_KEY as an environment variable.

---

MIT License — Built by Blackbox AI
