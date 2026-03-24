import { NextRequest, NextResponse } from 'next/server';
import { readAll, recordPush } from '@/lib/pipeline-store';
import type { BacklogItem } from '@/types/backlog';

// ─── Helpers ────────────────────────────────────────────────────────────────

function markdownBody(item: BacklogItem): string {
  return [
    `## User Story`,
    item.userStory,
    ``,
    `## Acceptance Criteria`,
    item.acceptanceCriteria.map(c => `- [ ] ${c}`).join('\n'),
    ``,
    `## Details`,
    `| Field | Value |`,
    `|-------|-------|`,
    `| **Priority** | ${item.priority} |`,
    `| **Story Points** | ${item.storyPoints} |`,
    `| **Type** | ${item.type} |`,
    `| **Tags** | ${item.tags.map(t => `\`${t}\``).join(', ')} |`,
    ``,
    `> **Source:** "${item.sourceQuote}"`,
    ``,
    `---`,
    `*Generated automatically by [FeedbackForge](https://github.com)*`,
  ].join('\n');
}

// ─── Destination handlers ────────────────────────────────────────────────────

async function pushToGitHub(item: BacklogItem): Promise<string> {
  const token = process.env.GITHUB_TOKEN!;
  const owner = process.env.GITHUB_OWNER!;
  const repo  = process.env.GITHUB_REPO!;

  const labels = [
    item.type.toLowerCase(),
    `priority: ${item.priority.toLowerCase()}`,
    ...item.tags.map(t => t.toLowerCase()),
  ];

  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title: item.title, body: markdownBody(item), labels }),
  });

  if (!res.ok) {
    const err: { message?: string } = await res.json();
    throw new Error(`GitHub: ${err.message ?? res.statusText}`);
  }
  const data: { html_url: string } = await res.json();
  return data.html_url;
}

async function pushToLinear(item: BacklogItem): Promise<string> {
  const apiKey = process.env.LINEAR_API_KEY!;
  const teamId = process.env.LINEAR_TEAM_ID!;

  const priorityMap: Record<string, number> = { Critical: 1, High: 2, Medium: 3, Low: 4 };

  const description = [
    `## User Story`,
    item.userStory,
    ``,
    `## Acceptance Criteria`,
    item.acceptanceCriteria.map(c => `- [ ] ${c}`).join('\n'),
    ``,
    `**Tags:** ${item.tags.join(', ')}`,
    `**Source:** "${item.sourceQuote}"`,
    ``,
    `*Generated automatically by FeedbackForge*`,
  ].join('\n');

  const mutation = `
    mutation CreateIssue($input: IssueCreateInput!) {
      issueCreate(input: $input) {
        success
        issue { id url }
      }
    }
  `;

  const res = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: { Authorization: apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: mutation,
      variables: {
        input: {
          teamId,
          title: item.title,
          description,
          priority: priorityMap[item.priority] ?? 3,
          estimate: item.storyPoints,
        },
      },
    }),
  });

  const data: { data?: { issueCreate?: { issue?: { url: string } } }; errors?: { message: string }[] } = await res.json();

  if (!res.ok || data.errors?.length) {
    throw new Error(`Linear: ${data.errors?.[0]?.message ?? 'Unknown error'}`);
  }
  return data.data?.issueCreate?.issue?.url ?? 'created';
}

async function pushToJira(item: BacklogItem): Promise<string> {
  const baseUrl    = process.env.JIRA_BASE_URL!;
  const email      = process.env.JIRA_EMAIL!;
  const token      = process.env.JIRA_API_TOKEN!;
  const projectKey = process.env.JIRA_PROJECT_KEY!;

  // Validate URL to prevent SSRF — must be https
  const parsed = new URL(baseUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('JIRA_BASE_URL must use https://');
  }

  const credentials = Buffer.from(`${email}:${token}`).toString('base64');

  const priorityMap: Record<string, string> = {
    Critical: 'Highest', High: 'High', Medium: 'Medium', Low: 'Low',
  };
  const typeMap: Record<string, string> = {
    Feature: 'Story', Bug: 'Bug', Enhancement: 'Task', Research: 'Task',
  };

  const description = {
    type: 'doc',
    version: 1,
    content: [
      { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'User Story' }] },
      { type: 'paragraph', content: [{ type: 'text', text: item.userStory }] },
      { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Acceptance Criteria' }] },
      {
        type: 'bulletList',
        content: item.acceptanceCriteria.map(c => ({
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: c }] }],
        })),
      },
      { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Source' }] },
      {
        type: 'blockquote',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: item.sourceQuote }] }],
      },
      {
        type: 'paragraph',
        content: [{
          type: 'text',
          text: `Tags: ${item.tags.join(', ')} · Story Points: ${item.storyPoints}`,
          marks: [{ type: 'em' }],
        }],
      },
    ],
  };

  const res = await fetch(`${baseUrl}/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        summary: item.title,
        description,
        issuetype: { name: typeMap[item.type] ?? 'Story' },
        priority: { name: priorityMap[item.priority] ?? 'Medium' },
      },
    }),
  });

  const data: { key?: string; errors?: unknown; errorMessages?: string[] } = await res.json();

  if (!res.ok || !data.key) {
    throw new Error(`Jira: ${JSON.stringify(data.errors ?? data.errorMessages)}`);
  }
  return `${baseUrl}/browse/${data.key}`;
}

async function pushToSlack(item: BacklogItem): Promise<string> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL!;

  const priorityEmoji: Record<string, string> = {
    Critical: '🔴', High: '🟠', Medium: '🟡', Low: '🟢',
  };

  const payload = {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: `📋 ${item.title}` },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Type:*\n${item.type}` },
          { type: 'mrkdwn', text: `*Priority:*\n${priorityEmoji[item.priority] ?? ''} ${item.priority}` },
          { type: 'mrkdwn', text: `*Story Points:*\n${item.storyPoints}` },
          { type: 'mrkdwn', text: `*Tags:*\n${item.tags.map(t => `\`${t}\``).join(' ')}` },
        ],
      },
      {
        type: 'section',
        text: { type: 'mrkdwn', text: `*User Story:*\n${item.userStory}` },
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Acceptance Criteria:*\n${item.acceptanceCriteria.map(c => `• ${c}`).join('\n')}`,
        },
      },
      {
        type: 'context',
        elements: [
          { type: 'mrkdwn', text: `📍 _"${item.sourceQuote}"_` },
          { type: 'mrkdwn', text: `🤖 Generated by FeedbackForge` },
        ],
      },
    ],
  };

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Slack: ${text}`);
  }
  return 'sent'; // Slack webhooks don't return a URL
}

// ─── Route handler ───────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { entryId?: string; itemId?: string; destination?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { entryId, itemId, destination } = body;
  if (!entryId || !itemId || !destination) {
    return NextResponse.json({ error: 'entryId, itemId, and destination are required.' }, { status: 400 });
  }

  const allowed = ['github', 'linear', 'jira', 'slack'];
  if (!allowed.includes(destination)) {
    return NextResponse.json({ error: `Unknown destination "${destination}".` }, { status: 400 });
  }

  // Look up the item from the pipeline store
  const entries = await readAll();
  const entry = entries.find(e => e.id === entryId);
  if (!entry) {
    return NextResponse.json({ error: 'Pipeline entry not found.' }, { status: 404 });
  }
  const item = entry.backlogItems.find(i => i.id === itemId);
  if (!item) {
    return NextResponse.json({ error: 'Backlog item not found in entry.' }, { status: 404 });
  }

  try {
    let ref: string;
    switch (destination) {
      case 'github': ref = await pushToGitHub(item); break;
      case 'linear': ref = await pushToLinear(item); break;
      case 'jira':   ref = await pushToJira(item);   break;
      case 'slack':  ref = await pushToSlack(item);  break;
      default:       throw new Error('Unknown destination');
    }

    await recordPush(entryId, itemId, destination, ref);
    return NextResponse.json({ ref });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Push failed.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
