/**
 * Unified Multi-Provider Cloud Qwen AI Gateway (Vercel Production + Local Dev)
 *
 * Enables Qwen AI to run directly on Vercel Serverless Functions without local Ollama:
 *   1. Custom OpenAI-Compatible (`AI_API_BASE_URL` + `AI_API_KEY` + `AI_MODEL`)
 *   2. Alibaba Qwen / DashScope Cloud (`QWEN_API_KEY` or `DASHSCOPE_API_KEY`)
 *   3. Groq Cloud (`GROQ_API_KEY` -> `qwen/qwen3-32b` + fast fallback cascade)
 *   4. OpenRouter (`OPENROUTER_API_KEY` -> `qwen/qwen3-32b` / `qwen/qwen-2.5-72b-instruct`)
 *   5. Optional User BYOK headers (`x-ai-provider`, `x-ai-key`, `x-ai-model`, `x-ai-base-url`)
 *      passed per-request over HTTPS (never persisted or logged server-side).
 */
import type { IncomingMessage } from 'node:http';
import { ThinkTagStreamParser } from './thinkParser.ts';

export type CloudProviderId = 'dashscope' | 'groq' | 'openrouter' | 'custom';

export interface ResolvedCloudConfig {
  provider: CloudProviderId;
  label: string;
  baseUrl: string;
  apiKey: string;
  models: string[];
  extraHeaders?: Record<string, string>;
  source: 'server-env' | 'user-byok';
}

const PROVIDER_DEFAULTS: Record<
  Exclude<CloudProviderId, 'custom'>,
  { label: string; baseUrl: string; models: string[] }
> = {
  dashscope: {
    label: 'Alibaba Qwen Cloud (DashScope)',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    models: ['qwen-plus', 'qwen3-32b', 'qwen-turbo'],
  },
  groq: {
    label: 'Groq Cloud (Qwen3-32B)',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['qwen/qwen3-32b', 'openai/gpt-oss-120b', 'llama-3.3-70b-versatile'],
  },
  openrouter: {
    label: 'OpenRouter (Qwen Cloud)',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['qwen/qwen3-32b', 'qwen/qwen-2.5-72b-instruct', 'qwen/qwen3-8b:free'],
  },
};

function readHeader(req: IncomingMessage | undefined, name: string): string | undefined {
  if (!req?.headers) return undefined;
  const raw = req.headers[name.toLowerCase()];
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (Array.isArray(raw) && raw[0]?.trim()) return raw[0].trim();
  return undefined;
}

export function isRunningOnVercel(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_URL);
}

/**
 * Resolves the highest-priority Cloud Qwen AI configuration from optional BYOK request headers
 * or server environment variables (Vercel Env Vars).
 */
export function resolveCloudAiConfig(req?: IncomingMessage): ResolvedCloudConfig | null {
  // 1. Optional user-provided BYOK key in request header (never persisted server-side)
  const byokKey = readHeader(req, 'x-ai-key');
  const byokProvider = (readHeader(req, 'x-ai-provider') || 'groq').toLowerCase() as CloudProviderId;
  const byokModel = readHeader(req, 'x-ai-model');
  const byokBaseUrl = readHeader(req, 'x-ai-base-url');

  if (byokKey && byokKey.length >= 10) {
    if (byokProvider === 'custom' && byokBaseUrl && /^https:\/\//i.test(byokBaseUrl)) {
      return {
        provider: 'custom',
        label: 'Custom Cloud AI (BYOK)',
        baseUrl: byokBaseUrl.replace(/\/+$/, ''),
        apiKey: byokKey,
        models: [byokModel || 'qwen3-32b'],
        source: 'user-byok',
      };
    }
    const preset =
      byokProvider === 'dashscope' || byokProvider === 'openrouter' || byokProvider === 'groq'
        ? PROVIDER_DEFAULTS[byokProvider]
        : PROVIDER_DEFAULTS.groq;
    const providerId: CloudProviderId =
      byokProvider === 'dashscope' || byokProvider === 'openrouter' || byokProvider === 'groq'
        ? byokProvider
        : 'groq';
    const models = byokModel
      ? [byokModel, ...preset.models.filter((m) => m !== byokModel)]
      : [...preset.models];
    return {
      provider: providerId,
      label: `${preset.label} (BYOK)`,
      baseUrl: preset.baseUrl,
      apiKey: byokKey,
      models,
      extraHeaders:
        providerId === 'openrouter'
          ? {
              'HTTP-Referer': 'https://chudichthuvien.vercel.app',
              'X-Title': 'Chu Dich Thu Vien',
            }
          : undefined,
      source: 'user-byok',
    };
  }

  // 2. Custom OpenAI-compatible Server Env
  const customKey = process.env.AI_API_KEY?.trim();
  const customUrl = process.env.AI_API_BASE_URL?.trim();
  if (customKey && customUrl) {
    const customModel = process.env.AI_MODEL?.trim() || 'qwen-plus';
    return {
      provider: 'custom',
      label: 'Cloud Qwen (Custom Endpoint)',
      baseUrl: customUrl.replace(/\/+$/, ''),
      apiKey: customKey,
      models: [customModel],
      source: 'server-env',
    };
  }

  // 3. Alibaba Qwen / DashScope Cloud
  const qwenKey = (process.env.QWEN_API_KEY || process.env.DASHSCOPE_API_KEY)?.trim();
  if (qwenKey) {
    const base =
      process.env.QWEN_API_BASE_URL?.trim()?.replace(/\/+$/, '') ||
      PROVIDER_DEFAULTS.dashscope.baseUrl;
    const configured = process.env.QWEN_CLOUD_MODEL?.trim();
    const models = configured
      ? [configured, ...PROVIDER_DEFAULTS.dashscope.models.filter((m) => m !== configured)]
      : [...PROVIDER_DEFAULTS.dashscope.models];
    return {
      provider: 'dashscope',
      label: PROVIDER_DEFAULTS.dashscope.label,
      baseUrl: base,
      apiKey: qwenKey,
      models,
      source: 'server-env',
    };
  }

  // 4. Groq Cloud (official hosted qwen/qwen3-32b — blazing fast on Vercel!)
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey && groqKey !== 'your_groq_api_key_here') {
    const configured = process.env.GROQ_MODEL?.trim();
    const models = configured
      ? [configured, ...PROVIDER_DEFAULTS.groq.models.filter((m) => m !== configured)]
      : [...PROVIDER_DEFAULTS.groq.models];
    return {
      provider: 'groq',
      label: PROVIDER_DEFAULTS.groq.label,
      baseUrl: PROVIDER_DEFAULTS.groq.baseUrl,
      apiKey: groqKey,
      models,
      source: 'server-env',
    };
  }

  // 5. OpenRouter Cloud
  const openrouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openrouterKey) {
    const configured = process.env.OPENROUTER_MODEL?.trim();
    const models = configured
      ? [configured, ...PROVIDER_DEFAULTS.openrouter.models.filter((m) => m !== configured)]
      : [...PROVIDER_DEFAULTS.openrouter.models];
    return {
      provider: 'openrouter',
      label: PROVIDER_DEFAULTS.openrouter.label,
      baseUrl: PROVIDER_DEFAULTS.openrouter.baseUrl,
      apiKey: openrouterKey,
      models,
      extraHeaders: {
        'HTTP-Referer': 'https://chudichthuvien.vercel.app',
        'X-Title': 'Chu Dich Thu Vien',
      },
      source: 'server-env',
    };
  }

  return null;
}

export interface CloudStreamOptions {
  config: ResolvedCloudConfig;
  preferredModel?: string;
  systemPrompt: string;
  userPrompt: string;
  enableThinking?: boolean;
  temperature?: number;
  maxTokens?: number;
  signal: AbortSignal;
  onMeta?: (model: string, providerLabel: string) => void;
  onThinking?: (delta: string) => void;
  onDelta?: (delta: string) => void;
}

export interface CloudStreamResult {
  ok: boolean;
  model: string;
  provider: CloudProviderId;
  thinking: string;
  content: string;
  ttftMs: number;
  error?: string;
}

/**
 * Streams a chat completion from any OpenAI-compatible Cloud Qwen provider
 * (Alibaba DashScope, Groq, OpenRouter, Custom) with automatic model cascade
 * and clean `<think>` tag separation.
 */
export async function streamCloudQwen(options: CloudStreamOptions): Promise<CloudStreamResult> {
  const { config } = options;
  const modelsToTry =
    options.preferredModel && config.models.includes(options.preferredModel)
      ? [options.preferredModel, ...config.models.filter((m) => m !== options.preferredModel)]
      : config.models;

  let lastError = 'Không thể kết nối Cloud AI';

  for (const model of modelsToTry) {
    const startedAt = Date.now();
    const reqCtrl = new AbortController();
    const connectTimer = setTimeout(() => reqCtrl.abort(), 25_000);
    const onParentAbort = () => reqCtrl.abort();
    options.signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const isQwen3 = model.toLowerCase().includes('qwen3');
      const userContent =
        isQwen3 && config.provider === 'groq'
          ? `${options.userPrompt}\n\n${options.enableThinking ? '/think' : '/no_think'}`
          : options.userPrompt;

      const resp = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
          ...(config.extraHeaders ?? {}),
        },
        signal: reqCtrl.signal,
        body: JSON.stringify({
          model,
          stream: true,
          temperature: options.temperature ?? 0.5,
          max_tokens: options.maxTokens ?? 2600,
          messages: [
            { role: 'system', content: options.systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      });
      clearTimeout(connectTimer);

      if (!resp.ok || !resp.body) {
        const errBody = await resp.text().catch(() => '');
        lastError = `${config.label} (${model}) HTTP ${resp.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`;
        continue;
      }

      options.onMeta?.(model, config.label);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      const thinkParser = new ThinkTagStreamParser();
      let sseBuf = '';
      let fullThinking = '';
      let fullContent = '';
      let ttftMs = 0;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuf += decoder.decode(value, { stream: true });
        const lines = sseBuf.split('\n');
        sseBuf = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;

          try {
            const json = JSON.parse(payload) as {
              choices?: Array<{
                delta?: { content?: string; reasoning?: string; reasoning_content?: string };
              }>;
            };
            const deltaObj = json.choices?.[0]?.delta;
            const reasoningChunk = deltaObj?.reasoning ?? deltaObj?.reasoning_content;
            if (reasoningChunk) {
              fullThinking += reasoningChunk;
              if (options.enableThinking) options.onThinking?.(reasoningChunk);
            }
            if (deltaObj?.content) {
              const { thinkingDelta, contentDelta } = thinkParser.push(deltaObj.content);
              if (thinkingDelta) {
                fullThinking += thinkingDelta;
                if (options.enableThinking) options.onThinking?.(thinkingDelta);
              }
              if (contentDelta) {
                if (!ttftMs) ttftMs = Date.now() - startedAt;
                fullContent += contentDelta;
                options.onDelta?.(contentDelta);
              }
            }
          } catch {
            // ignore partial SSE JSON frames
          }
        }
      }

      const rest = thinkParser.flush();
      if (rest.thinkingDelta) {
        fullThinking += rest.thinkingDelta;
        if (options.enableThinking) options.onThinking?.(rest.thinkingDelta);
      }
      if (rest.contentDelta) {
        if (!ttftMs) ttftMs = Date.now() - startedAt;
        fullContent += rest.contentDelta;
        options.onDelta?.(rest.contentDelta);
      }

      if (fullContent.trim().length > 0) {
        return {
          ok: true,
          model,
          provider: config.provider,
          thinking: fullThinking,
          content: fullContent.trim(),
          ttftMs: ttftMs || Date.now() - startedAt,
        };
      }
      lastError = `${config.label} (${model}) trả về nội dung rỗng`;
    } catch (err) {
      if (options.signal.aborted) throw new Error('aborted', { cause: err });
      lastError = err instanceof Error ? err.message : 'Lỗi kết nối Cloud AI';
    } finally {
      clearTimeout(connectTimer);
      options.signal.removeEventListener('abort', onParentAbort);
    }
  }

  return {
    ok: false,
    model: modelsToTry[0] ?? 'qwen/qwen3-32b',
    provider: config.provider,
    thinking: '',
    content: '',
    ttftMs: 0,
    error: lastError,
  };
}

