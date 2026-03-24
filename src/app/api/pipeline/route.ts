import { NextRequest, NextResponse } from 'next/server';
import { readAll, deleteEntry } from '@/lib/pipeline-store';

/** Which push destinations have all required env vars set. */
function configuredDestinations(): string[] {
  const out: string[] = [];
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO) {
    out.push('github');
  }
  if (process.env.LINEAR_API_KEY && process.env.LINEAR_TEAM_ID) {
    out.push('linear');
  }
  if (
    process.env.JIRA_BASE_URL &&
    process.env.JIRA_EMAIL &&
    process.env.JIRA_API_TOKEN &&
    process.env.JIRA_PROJECT_KEY
  ) {
    out.push('jira');
  }
  if (process.env.SLACK_WEBHOOK_URL) {
    out.push('slack');
  }
  return out;
}

export async function GET(): Promise<NextResponse> {
  const entries = await readAll();
  return NextResponse.json({ entries, configuredDestinations: configuredDestinations() });
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id parameter.' }, { status: 400 });
  }
  const deleted = await deleteEntry(id);
  return NextResponse.json({ success: deleted });
}
