/**
 * Server-side async loader for the Dendory/tarot reference dataset.
 * Uses `node:fs/promises` + module-level Promise singleton cache to avoid
 * blocking the event loop or repeating disk reads on warm serverless instances.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

export interface TarotReferenceRow {
  card1: string;
  card2: string;
  card3: string;
  reading: string;
}

const CSV_PATH = path.resolve(process.cwd(), 'src', 'data', 'tarot', 'tarot_readings.csv');

let _loadPromise: Promise<TarotReferenceRow[]> | null = null;

function parseCSVRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function normalizeCardName(name: string): string {
  return name
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadTarotReferenceDataset(): Promise<TarotReferenceRow[]> {
  if (_loadPromise) return _loadPromise;

  _loadPromise = (async () => {
    try {
      const content = await fs.readFile(CSV_PATH, 'utf8');
      const lines = content.split('\n').filter((l) => l.trim().length > 0);
      if (lines.length < 2) return [];

      const headers = parseCSVRow(lines[0]);
      const idx = {
        card1: headers.indexOf('Card 1'),
        card2: headers.indexOf('Card 2'),
        card3: headers.indexOf('Card 3'),
        reading: headers.indexOf('Reading'),
      };
      if (idx.card1 < 0 || idx.reading < 0) return [];

      return lines.slice(1).map((line) => {
        const cols = parseCSVRow(line);
        return {
          card1: cols[idx.card1] ?? '',
          card2: cols[idx.card2] ?? '',
          card3: cols[idx.card3] ?? '',
          reading: cols[idx.reading] ?? '',
        };
      });
    } catch {
      return [];
    }
  })();

  return _loadPromise;
}

export async function findTarotReferenceReadings(
  cards: string[],
  limit = 3,
): Promise<TarotReferenceRow[]> {
  const dataset = await loadTarotReferenceDataset();
  if (dataset.length === 0 || cards.length === 0) return [];

  const normalised = cards.map(normalizeCardName);
  const scored = dataset.map((row) => {
    const rowCards = [row.card1, row.card2, row.card3].map(normalizeCardName);
    let matches = 0;
    for (const n of normalised) {
      if (rowCards.some((rc) => rc.includes(n) || n.includes(rc))) {
        matches++;
      }
    }
    return { row, matches };
  });

  return scored
    .filter((s) => s.matches > 0)
    .sort((a, b) => b.matches - a.matches)
    .slice(0, limit)
    .map((s) => s.row);
}

export async function findClosestTarotReadingExamples(
  cards: string[],
  limit = 3,
): Promise<TarotReferenceRow[]> {
  return findTarotReferenceReadings(cards, limit);
}

export async function prepareTarotReferenceContext(
  cards: string[],
  limit = 3,
): Promise<string> {
  const refs = await findTarotReferenceReadings(cards, limit);
  if (refs.length === 0) return '';

  const lines = refs.map((r, i) => {
    const cardList = [r.card1, r.card2, r.card3].filter(Boolean).join(' + ');
    return `[Ref ${i + 1}] Cards: ${cardList}\nSymbolic meaning: ${r.reading}`;
  });

  return (
    `ENGLISH SYMBOLIC REFERENCES (${refs.length} found — for internal reference only):\n` +
    `These are example readings from the Dendory/tarot dataset. ` +
    `Extract the SYMBOLIC MEANING internally. ` +
    `Do NOT copy, translate, or quote them. Answer in Vietnamese based on the user's actual question.\n\n` +
    lines.join('\n\n')
  );
}
