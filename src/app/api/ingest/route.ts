import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import type { GenerateResponse } from '@/types/backlog';
import { appendEntry } from '@/lib/pipeline-store';

const SYSTEM_PROMPT = `You are a senior product manager with deep expertise in agile methodologies and user-centered design.

Your task is to analyze raw customer feedback and transform it into structured, product-ready backlog items. Each distinct theme, pain point, or request in the feedback should become its own backlog item.

For each backlog item, provide:
- id: a unique slug-style identifier (e.g., "feat-001", "bug-002")
- title: a concise, action-oriented title (max 10 words)
- type: one of "Feature", "Bug", "Enhancement", "Research"
- priority: one of "Critical", "High", "Medium", "Low" (based on impact and frequency signals in the feedback)
- userStory: a proper user story in the format "As a [user type], I want [goal] so that [benefit]"
- acceptanceCriteria: an array of 3-5 specific, testable acceptance criteria (each starting with "Given/When/Then" or a clear condition)
- storyPoints: a Fibonacci estimate from [1, 2, 3, 5, 8, 13] based on complexity
- tags: 2-4 relevant category tags (e.g., "UX", "Performance", "Onboarding", "API", "Mobile", "Billing")
- sourceQuote: the direct quote or paraphrase from the feedback that inspired this item

Also provide a top-level "summary" string: a 1-2 sentence executive summary of all the feedback themes.

Return ONLY valid JSON matching this structure:
{
  "summary": "string",
  "backlogItems": [
    {
      "id": "string",
      "title": "string",
      "type": "Feature | Bug | Enhancement | Research",
      "priority": "Critical | High | Medium | Low",
      "userStory": "string",
      "acceptanceCriteria": ["string"],
      "storyPoints": number,
      "tags": ["string"],
      "sourceQuote": "string"
    }
  ]
}

Be thorough — find all distinct actionable themes. Merge near-duplicate requests. Do not invent requests not implied by the feedback.`;

export async function POST(req: NextRequest) {
  // API key auth
  const ingestKey = process.env.FEEDBACKFORGE_API_KEY;
  const callerKey = req.headers.get('x-api-key');

  if (!ingestKey || !callerKey || callerKey !== ingestKey) {
    return NextResponse.json(
      { error: 'Unauthorized. Provide a valid x-api-key header.' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const feedback: string = body?.feedback;

    if (!feedback || typeof feedback !== 'string' || feedback.trim().length < 10) {
      return NextResponse.json(
        { error: 'Please provide at least 10 characters of feedback.' },
        { status: 400 }
      );
    }

    if (feedback.length > 20000) {
      return NextResponse.json(
        { error: 'Feedback is too long. Please limit to 20,000 characters.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenRouter API key is not configured.' },
        { status: 500 }
      );
    }

    const model: string = body?.model || 'anthropic/claude-opus-4';

    const client = new OpenAI({
      apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
    });

    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Here is the customer feedback to analyze:\n\n${feedback.trim()}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
      max_tokens: 4096,
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      return NextResponse.json(
        { error: 'No response received from AI.' },
        { status: 500 }
      );
    }

    const parsed: GenerateResponse = JSON.parse(rawContent);

    if (!parsed.backlogItems || !Array.isArray(parsed.backlogItems)) {
      return NextResponse.json(
        { error: 'Unexpected response format from AI.' },
        { status: 500 }
      );
    }

    // Persist to pipeline store (non-fatal — never block the response)
    try {
      await appendEntry({
        id: crypto.randomUUID(),
        receivedAt: new Date().toISOString(),
        source: (body?.source as string | undefined)
          ?? req.headers.get('user-agent')?.split('/')[0]?.split(' ')[0]
          ?? 'webhook',
        feedbackSnippet: feedback.trim().slice(0, 200),
        model,
        summary: parsed.summary,
        backlogItems: parsed.backlogItems,
        pushed: {},
      });
    } catch {
      // Storage failure is non-fatal
    }

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    console.error('[/api/ingest] Error:', err);
    const message =
      err instanceof Error ? err.message : 'An unexpected error occurred.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
