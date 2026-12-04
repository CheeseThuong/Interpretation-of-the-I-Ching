import { describe, expect, it } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import healthHandler from '../../../api/ai/health';
import interpretHandler from '../../../api/ai/interpret';

function createMockResponse() {
  const chunks: string[] = [];
  let statusCode = 200;
  const headers: Record<string, string> = {};
  let ended = false;

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(val: number) {
      statusCode = val;
    },
    get writableEnded() {
      return ended;
    },
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = v;
    },
    flushHeaders() {},
    on() {},
    write(chunk: string) {
      chunks.push(chunk);
      return true;
    },
    end(finalChunk?: string) {
      if (finalChunk) chunks.push(finalChunk);
      ended = true;
    },
  } as unknown as ServerResponse;

  return { res, getBody: () => chunks.join(''), getStatus: () => statusCode, headers };
}

describe('AI Endpoints Resilience & Fallback', () => {
  it('GET /api/ai/health returns graceful offline status & guideLine when Ollama is unreachable', async () => {
    const prevUrl = process.env.OLLAMA_BASE_URL;
    const prevGroq = process.env.GROQ_API_KEY;
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:19999';
    delete process.env.GROQ_API_KEY;
    try {
      const req = { method: 'GET' } as IncomingMessage;
      const mock = createMockResponse();
      await healthHandler(req, mock.res);

      expect(mock.getStatus()).toBe(200);
      const parsed = JSON.parse(mock.getBody());
      expect(parsed.online).toBe(false);
      expect(parsed.guideLine).toContain('ollama serve');
      expect(parsed.ragIndex.ready).toBe(true);
      expect(parsed.ragIndex.chunkCount).toBeGreaterThan(100);
    } finally {
      process.env.OLLAMA_BASE_URL = prevUrl;
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
    }
  });

  it('POST /api/ai/interpret streams citations first then graceful SSE error fallback when Ollama is offline', async () => {
    const prevUrl = process.env.OLLAMA_BASE_URL;
    const prevGroq = process.env.GROQ_API_KEY;
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:19999';
    delete process.env.GROQ_API_KEY;
    try {
      const req = {
        method: 'POST',
        body: {
          question: 'Tôi có nên đổi việc trong tháng này không?',
          topic: 'Sự nghiệp & Công danh',
          primaryHexagram: { no: 1, name: 'Thuần Càn', chineseName: '乾為天' },
          changedHexagram: { no: 44, name: 'Thiên Phong Cấu', chineseName: '天風姤' },
          movingLines: [1],
        },
      } as unknown as IncomingMessage & { body: unknown };

      const mock = createMockResponse();
      await interpretHandler(req, mock.res);

      expect(mock.headers['content-type']).toContain('text/event-stream');
      const rawSse = mock.getBody();
      expect(rawSse).toContain('"type":"citations"');
      expect(rawSse).toContain('"type":"error"');
      expect(rawSse).toContain('ollama serve');
    } finally {
      process.env.OLLAMA_BASE_URL = prevUrl;
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
    }
  });
});

