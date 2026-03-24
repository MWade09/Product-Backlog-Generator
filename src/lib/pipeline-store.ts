import { promises as fs } from 'fs';
import path from 'path';
import type { PipelineEntry } from '@/types/backlog';

const DATA_DIR  = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'pipeline.json');

async function ensureFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, '[]', 'utf-8');
  }
}

export async function readAll(): Promise<PipelineEntry[]> {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, 'utf-8');
  return JSON.parse(raw) as PipelineEntry[];
}

/** Prepend a new entry, keep newest 500. */
export async function appendEntry(entry: PipelineEntry): Promise<void> {
  const all = await readAll();
  all.unshift(entry);
  await fs.writeFile(DATA_FILE, JSON.stringify(all.slice(0, 500), null, 2), 'utf-8');
}

export async function deleteEntry(id: string): Promise<boolean> {
  const all = await readAll();
  const filtered = all.filter(e => e.id !== id);
  if (filtered.length === all.length) return false;
  await fs.writeFile(DATA_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
  return true;
}

/** Persist a push reference after successfully sending to a destination. */
export async function recordPush(
  entryId: string,
  itemId: string,
  destination: string,
  ref: string,
): Promise<void> {
  const all = await readAll();
  const entry = all.find(e => e.id === entryId);
  if (!entry) return;
  entry.pushed[`${itemId}:${destination}`] = ref;
  await fs.writeFile(DATA_FILE, JSON.stringify(all, null, 2), 'utf-8');
}
