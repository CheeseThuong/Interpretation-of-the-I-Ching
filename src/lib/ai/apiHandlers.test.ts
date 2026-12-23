import { describe, expect, it } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import healthHandler from '../../../api/_lib/handlers/aiHealth';
import interpretHandler from '../../../api/_lib/handlers/aiInterpret';
import readTarotHandler from '../../../api/_lib/handlers/readTarot';
import { resolveCloudAiConfig } from './cloudProvider';
import { computeDivinationCalendar, gregorianToJdn } from '../../utils/lunarCalendar';
import {
  analyzeDungThanAndLucHao,
  computeChuHyMovingLineRule,
} from '../../utils/ichingDeterministic';
import { evaluateChoiceDetailed } from '../../utils/decision';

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

describe('Astronomical Can Chi, Chu Hy Rules & MCDA Algorithms', () => {
  it('computes exact Julian Day Can Chi and Tuần Không (2024-02-10 = Giáp Thìn, Dần-Mão không)', () => {
    expect(gregorianToJdn(2024, 2, 10)).toBe(2460351);
    const cal = computeDivinationCalendar(new Date(2024, 1, 10, 10, 0, 0));
    expect(cal.dayCanChi).toBe('Giáp Thìn');
    expect(cal.voidBranches).toEqual(['Dần', 'Mão']);
  });

  it('applies canonical Chu Hy 0..6 moving-line rules accurately', () => {
    expect(computeChuHyMovingLineRule([], 1).focusTarget).toBe('primary_judgment');
    expect(computeChuHyMovingLineRule([3], 2).primaryFocusLineNo).toBe(3);
    expect(computeChuHyMovingLineRule([2, 5], 11).primaryFocusLineNo).toBe(5);
    expect(computeChuHyMovingLineRule([1, 2, 3], 11).focusTarget).toBe('dual_judgment');
    expect(computeChuHyMovingLineRule([1, 2, 4, 6], 11).primaryFocusLineNo).toBe(3); // static [3, 5] -> lower 3
    expect(computeChuHyMovingLineRule([1, 2, 3, 4, 6], 11).primaryFocusLineNo).toBe(5); // single static 5
    expect(computeChuHyMovingLineRule([1, 2, 3, 4, 5, 6], 1).ruleTitle).toContain('Dụng Cửu');
  });

  it('selects Phụ Mẫu + Thê Tài as Dụng Thần for vehicle/property purchase questions', () => {
    const dt = analyzeDungThanAndLucHao({
      question: 'Tôi có nên mua xe mới vào thời điểm này không?',
      topic: 'Tài chính & Mua sắm tài sản',
      voidBranches: ['Tuất', 'Hợi'],
      monthElement: 'Thủy',
    });
    expect(dt.dungThan).toBe('Phụ Mẫu');
    expect(dt.secondaryDungThan).toBe('Thê Tài');
  });

  it('computes 4-dimensional MCDA sub-metrics in evaluateChoiceDetailed', () => {
    const res = evaluateChoiceDetailed(
      'Chuẩn bị kỹ nền tảng và thử nghiệm từng bước nhỏ',
      'Cơ hội dài hạn nhưng cần kiểm soát rủi ro',
      'low',
      'medium',
    );
    expect(res.metrics).toBeDefined();
    expect(res.metrics?.safety).toBeGreaterThan(60);
    expect(res.rationale?.length).toBeGreaterThan(10);
  });
});

const CLOUD_ENV_KEYS = [
  'OLLAMA_BASE_URL',
  'GROQ_API_KEY',
  'QWEN_API_KEY',
  'DASHSCOPE_API_KEY',
  'OPENROUTER_API_KEY',
  'AI_API_KEY',
  'AI_API_BASE_URL',
  'AI_MODEL',
  'VERCEL',
  'VERCEL_ENV',
  'VERCEL_URL',
  'FEATURE_REMOTE_AI_ENABLED',
  'FEATURE_OLLAMA_HTTP_ENABLED',
] as const;

function saveAndClearCloudEnv(): Record<string, string | undefined> {
  const saved: Record<string, string | undefined> = {};
  for (const k of CLOUD_ENV_KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  return saved;
}

function restoreCloudEnv(saved: Record<string, string | undefined>) {
  for (const k of CLOUD_ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
}

describe('AI Endpoints Multi-Tier Resilience & Zero-Failure Synthesis', () => {
  it('GET /api/ai/health returns algorithmic-rag ready mode when local Ollama & Cloud are absent', async () => {
    const saved = saveAndClearCloudEnv();
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:19999';
    try {
      const req = { method: 'GET', headers: {} } as unknown as IncomingMessage;
      const mock = createMockResponse();
      await healthHandler(req, mock.res);

      expect(mock.getStatus()).toBe(200);
      const parsed = JSON.parse(mock.getBody());
      expect(parsed.mode).toBe('algorithmic-rag');
      expect(parsed.ragIndex.ready).toBe(true);
      expect(parsed.ragIndex.chunkCount).toBeGreaterThan(100);
    } finally {
      restoreCloudEnv(saved);
    }
  }, 15000);

  it('POST /api/ai/interpret blocks with 403 REMOTE_AI_DISABLED under V5 defaults and works when legacy rollback flag is ON', async () => {
    const saved = saveAndClearCloudEnv();
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:19999';
    try {
      const sampleReq = {
        method: 'POST',
        headers: {},
        body: {
          question: 'Tôi có nên mua xe mới vào thời điểm này không?',
          topic: 'Tài chính & Mua sắm tài sản',
          enableThinking: true,
          primaryHexagram: {
            no: 2,
            name: 'Thuần Khôn',
            chineseName: '坤為地',
            judgment: 'Khôn: Nguyên hanh lợi trinh.',
            image: 'Thế đất thuận dày, quân tử hậu đức tải vật.',
          },
          changedHexagram: {
            no: 15,
            name: 'Địa Sơn Khiêm',
            chineseName: '地山謙',
            judgment: 'Khiêm: Hanh, quân tử hữu chung.',
          },
          movingLines: [3],
        },
      } as unknown as IncomingMessage & { body: unknown };

      // 1. Explicit FEATURE_REMOTE_AI_ENABLED=false returns 403 REMOTE_AI_DISABLED
      process.env.FEATURE_REMOTE_AI_ENABLED = 'false';
      process.env.FEATURE_OLLAMA_HTTP_ENABLED = 'false';
      const blockedMock = createMockResponse();
      await interpretHandler(sampleReq, blockedMock.res);
      expect(blockedMock.getStatus()).toBe(403);
      expect(JSON.parse(blockedMock.getBody()).code).toBe('REMOTE_AI_DISABLED');

      // 2. Default / enabled mode preserves SSE algorithmic fallback when no cloud key is present
      process.env.FEATURE_REMOTE_AI_ENABLED = 'true';
      const mock = createMockResponse();
      await interpretHandler(sampleReq, mock.res);

      expect(mock.headers['content-type']).toContain('text/event-stream');
      const rawSse = mock.getBody();
      expect(rawSse).toContain('"type":"citations"');
      expect(rawSse).toContain('"engine":"algorithmic-rag"');
      expect(rawSse).toContain('### 1. Tổng Quan Quẻ Chủ & Quẻ Biến');
      expect(rawSse).toContain('### 4. Góc Cổ Thư Chiêm Nghiệm');
      expect(rawSse).toContain('"type":"done"');
    } finally {
      restoreCloudEnv(saved);
    }
  }, 15000);

  it('POST /api/read-tarot returns 403 when FEATURE_TAROT_ENABLED=false and permits validation when true', async () => {
    const prevFlag = process.env.FEATURE_TAROT_ENABLED;
    const callTarot = async () => {
      let status = 200;
      let body: unknown = null;
      await readTarotHandler(
        { method: 'POST', body: {} },
        {
          status(code: number) {
            status = code;
            return {
              json(payload: unknown) {
                body = payload;
              },
            };
          },
        },
      );
      return { status, body };
    };

    try {
      process.env.FEATURE_TAROT_ENABLED = 'false';
      const offRes = await callTarot();
      expect(offRes.status).toBe(403);
      expect((offRes.body as { code?: string }).code).toBe('FEATURE_TAROT_DISABLED');

      process.env.FEATURE_TAROT_ENABLED = 'true';
      const onRes = await callTarot();
      expect(onRes.status).toBe(400);
    } finally {
      if (prevFlag === undefined) delete process.env.FEATURE_TAROT_ENABLED;
      else process.env.FEATURE_TAROT_ENABLED = prevFlag;
    }
  });

  it('resolveCloudAiConfig prioritizes BYOK headers, DashScope, Groq, OpenRouter, and Vercel Cloud health', async () => {
    const saved = saveAndClearCloudEnv();
    try {
      // 1. BYOK header resolves even with no server env
      const byok = resolveCloudAiConfig({
        headers: { 'x-ai-provider': 'dashscope', 'x-ai-key': 'sk-test-byok-key-12345', 'x-ai-model': 'qwen-plus' },
      } as unknown as IncomingMessage);
      expect(byok?.provider).toBe('dashscope');
      expect(byok?.source).toBe('user-byok');
      expect(byok?.models[0]).toBe('qwen-plus');

      // 2. Server env GROQ_API_KEY resolves qwen/qwen3-32b first on Vercel
      process.env.GROQ_API_KEY = 'gsk_test_vercel_key_12345';
      process.env.VERCEL = '1';
      const groq = resolveCloudAiConfig();
      expect(groq?.provider).toBe('groq');
      expect(groq?.models[0]).toBe('qwen/qwen3-32b');

      // 3. /api/ai/health stays browser://webgpu-local under Zero-Paid-API defaults, and returns cloud-ai only when explicitly enabled
      const req = { method: 'GET', headers: {} } as unknown as IncomingMessage;
      delete process.env.FEATURE_REMOTE_AI_ENABLED;
      delete process.env.FEATURE_OLLAMA_HTTP_ENABLED;
      const disabledMock = createMockResponse();
      await healthHandler(req, disabledMock.res);
      expect(disabledMock.getStatus()).toBe(200);
      expect(JSON.parse(disabledMock.getBody()).baseUrl).toBe('browser://webgpu-local');

      process.env.FEATURE_REMOTE_AI_ENABLED = 'true';
      const mock = createMockResponse();
      await healthHandler(req, mock.res);
      expect(mock.getStatus()).toBe(200);
      const body = JSON.parse(mock.getBody()) as { online: boolean; mode: string; configuredChatModel: string };
      expect(body.online).toBe(true);
      expect(body.mode).toBe('cloud-ai');
      expect(body.configuredChatModel).toBe('qwen/qwen3-32b');
    } finally {
      restoreCloudEnv(saved);
    }
  });
});
