/**
 * Server-side async loader for the ZodiacViews/zodiac-horoscope-daily dataset.
 * Uses `node:fs/promises` + module-level Promise singleton cache so cold-start
 * concurrent requests never race or block the event loop.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

export interface ZodiacDailyEntry {
  instruction: string;
  input: string;
  output: string;
}

const JSONL_PATH = path.resolve(
  process.cwd(),
  'src',
  'data',
  'zodiac',
  'zodiac_horoscope_daily.jsonl',
);

let _loadPromise: Promise<ZodiacDailyEntry[]> | null = null;

export function loadZodiacReferenceDataset(): Promise<ZodiacDailyEntry[]> {
  if (_loadPromise) return _loadPromise;

  _loadPromise = (async () => {
    try {
      const raw = await fs.readFile(JSONL_PATH, 'utf8');
      return raw
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as ZodiacDailyEntry);
    } catch {
      return [];
    }
  })();

  return _loadPromise;
}

export async function findZodiacDailyReferences(
  sign: string,
  _date?: string,
  limit = 2,
): Promise<ZodiacDailyEntry[]> {
  const dataset = await loadZodiacReferenceDataset();
  if (!dataset.length) return [];

  const signLower = sign.toLowerCase();
  const matches = dataset.filter(
    (entry) =>
      entry.instruction.toLowerCase().includes(signLower) ||
      entry.input.toLowerCase().includes(signLower),
  );
  if (matches.length <= limit) return matches;
  const offset = Math.floor(Math.random() * (matches.length - limit));
  return matches.slice(offset, offset + limit);
}

export async function prepareZodiacReferenceContext(
  sign: string,
  date?: string,
  limit = 2,
): Promise<string> {
  const refs = await findZodiacDailyReferences(sign, date, limit);
  if (!refs.length) return '';
  const snippets = refs.map(
    (r, i) => `[ZodiacRef ${i + 1}] ${r.instruction} | ${r.output.slice(0, 200)}`,
  );
  return `ZODIAC DATASET REFERENCES (${sign} — symbolic lens only, DO NOT copy verbatim):\n${snippets.join('\n')}`;
}
