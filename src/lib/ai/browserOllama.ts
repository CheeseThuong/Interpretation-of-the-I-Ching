/**
 * Client-side Direct Browser-to-Ollama Connector
 * Enables connecting directly from the user's browser to `http://127.0.0.1:11434`
 * (or a custom Ollama / Cloudflare Tunnel URL) even when the frontend is hosted on Vercel!
 */

import type { InterpretHexagramPayload, RagCitation } from '../../types/rag.js';
import { computeFullAlgorithmicAnalysis } from '../../utils/ichingDeterministic.js';
import { buildInterpretUserPrompt, ICHING_OLLAMA_SYSTEM_PROMPT } from './ichingPrompt.js';
import { ThinkTagStreamParser } from './thinkParser.js';

const CUSTOM_URL_STORAGE_KEY = 'kinhdich_ollama_custom_url';

export function getSavedOllamaUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(CUSTOM_URL_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveCustomOllamaUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem(CUSTOM_URL_STORAGE_KEY, clean);
    else localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function isEmbeddingName(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.includes('embed') || lower.includes('bge-') || lower.includes('minilm');
}

export async function probeBrowserDirectOllama(customUrl?: string): Promise<{
  reachable: boolean;
  baseUrl: string;
  chatModels: string[];
} | null> {
  const candidates = Array.from(
    new Set(
      [customUrl || getSavedOllamaUrl(), 'http://127.0.0.1:11434', 'http://localhost:11434'].filter(
        Boolean,
      ),
    ),
  );

  for (const rawUrl of candidates) {
    const baseUrl = rawUrl.replace(/\/+$/, '');
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1600);
      const resp = await fetch(`${baseUrl}/api/tags`, {
        method: 'GET',
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) continue;
      const data = (await resp.json()) as { models?: Array<{ name: string }> };
      const chatModels = (data.models ?? [])
        .map((m) => m.name)
        .filter((n) => !isEmbeddingName(n));
      if (chatModels.length > 0) {
        return { reachable: true, baseUrl, chatModels };
      }
    } catch {
      // Browser CORS or local Ollama not running; try next candidate
    }
  }
  return null;
}

export async function streamFromBrowserDirectOllama(params: {
  baseUrl: string;
  model: string;
  payload: InterpretHexagramPayload;
  citations: RagCitation[];
  signal: AbortSignal;
  onThinking: (delta: string) => void;
  onDelta: (delta: string) => void;
}): Promise<{ durationMs: number }> {
  const startedAt = Date.now();
  const ichingCitations = params.citations.filter((c) => c.category === 'iching_core');
  const classicalCitations = params.citations.filter((c) => c.category === 'classical_reference');
  const algo = computeFullAlgorithmicAnalysis({
    payload: params.payload,
    monthElement: params.payload.monthElement,
    voidBranches: params.payload.voidBranches,
  });

  const userPrompt = buildInterpretUserPrompt(
    params.payload,
    ichingCitations,
    classicalCitations,
    algo,
  );

  const resp = await fetch(`${params.baseUrl.replace(/\/+$/, '')}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      model: params.model,
      stream: true,
      think: params.payload.enableThinking ?? false,
      keep_alive: '15m',
      messages: [
        { role: 'system', content: ICHING_OLLAMA_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      options: {
        num_ctx: 8192,
        temperature: 0.65,
        top_p: 0.9,
      },
    }),
  });

  if (!resp.ok || !resp.body) {
    throw new Error(`Browser Ollama HTTP ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const thinkParser = new ThinkTagStreamParser();
  let lineBuf = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    lineBuf += decoder.decode(value, { stream: true });
    const lines = lineBuf.split('\n');
    lineBuf = lines.pop() ?? '';

    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      let chunk: { message?: { content?: string; thinking?: string }; error?: string };
      try {
        chunk = JSON.parse(trimmed);
      } catch {
        continue;
      }
      if (chunk.error) throw new Error(chunk.error);
      if (chunk.message?.thinking) params.onThinking(chunk.message.thinking);
      if (chunk.message?.content) {
        const { thinkingDelta, contentDelta } = thinkParser.push(chunk.message.content);
        if (thinkingDelta) params.onThinking(thinkingDelta);
        if (contentDelta) params.onDelta(contentDelta);
      }
    }
  }

  const rest = thinkParser.flush();
  if (rest.thinkingDelta) params.onThinking(rest.thinkingDelta);
  if (rest.contentDelta) params.onDelta(rest.contentDelta);

  return { durationMs: Date.now() - startedAt };
}

