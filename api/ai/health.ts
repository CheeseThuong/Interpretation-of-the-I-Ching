import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRagIndexStatus } from '../../src/lib/rag/retriever.js';
import type { OllamaHealthResponse, OllamaModelInfo } from '../../src/types/rag.js';

interface OllamaTagsPayload {
  models?: Array<{
    name: string;
    size?: number;
    modified_at?: string;
    details?: {
      parameter_size?: string;
      quantization_level?: string;
      family?: string;
    };
  }>;
}

function isEmbeddingModelName(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.includes('embed') ||
    lower.includes('bge-') ||
    lower.includes('nomic-embed') ||
    lower.includes('mxbai-embed') ||
    lower.includes('all-minilm')
  );
}

function sendJson(res: ServerResponse, statusCode: number, payload: OllamaHealthResponse) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function healthHandler(req: IncomingMessage, res: ServerResponse) {
  if (req.method && req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');
  const configuredChatModel = process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b';
  const configuredEmbedModel = process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b';
  const numCtx = Number(process.env.OLLAMA_NUM_CTX) || 8192;
  const ragIndex = getRagIndexStatus();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const resp = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!resp.ok) {
      throw new Error(`Ollama trả về mã lỗi HTTP ${resp.status}`);
    }

    const data = (await resp.json()) as OllamaTagsPayload;
    const rawModels = data.models ?? [];

    const models: OllamaModelInfo[] = rawModels.map((m) => ({
      name: m.name,
      size: m.size ?? 0,
      modifiedAt: m.modified_at,
      parameterSize: m.details?.parameter_size,
      quantizationLevel: m.details?.quantization_level,
      isEmbedding: isEmbeddingModelName(m.name),
    }));

    const chatModels = models.filter((m) => !m.isEmbedding).map((m) => m.name);
    const embedModels = models.filter((m) => m.isEmbedding).map((m) => m.name);

    const matchModel = (list: string[], target: string) =>
      list.some((m) => m === target || m.startsWith(`${target.split(':')[0]}:`));

    const hasConfiguredChatModel = chatModels.includes(configuredChatModel);
    const hasConfiguredEmbedModel =
      embedModels.includes(configuredEmbedModel) || matchModel(embedModels, configuredEmbedModel);

    let guideLine: string | undefined;
    if (chatModels.length === 0) {
      guideLine = `Chưa có model hội thoại trên Ollama — hãy chạy: ollama pull ${configuredChatModel}`;
    } else if (!hasConfiguredChatModel) {
      guideLine = `Model mặc định "${configuredChatModel}" chưa tải — đang dùng "${chatModels[0]}" hoặc chạy: ollama pull ${configuredChatModel}`;
    }

    return sendJson(res, 200, {
      online: true,
      baseUrl,
      configuredChatModel: hasConfiguredChatModel
        ? configuredChatModel
        : chatModels[0] || configuredChatModel,
      configuredEmbedModel,
      numCtx,
      models,
      chatModels,
      embedModels,
      hasConfiguredChatModel,
      hasConfiguredEmbedModel,
      ragIndex,
      guideLine,
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Không thể kết nối Ollama';
    // Cloud fallback on Vercel when local Ollama is unreachable but GROQ_API_KEY is configured
    if (process.env.GROQ_API_KEY) {
      const cloudModel = 'qwen/qwen3-32b';
      return sendJson(res, 200, {
        online: true,
        baseUrl: 'cloud://groq-qwen-fallback',
        configuredChatModel: cloudModel,
        configuredEmbedModel,
        numCtx,
        models: [
          {
            name: cloudModel,
            size: 0,
            parameterSize: '32B (Cloud Fallback)',
            isEmbedding: false,
          },
        ],
        chatModels: [cloudModel],
        embedModels: [],
        hasConfiguredChatModel: true,
        hasConfiguredEmbedModel: false,
        ragIndex,
      });
    }

    return sendJson(res, 200, {
      online: false,
      baseUrl,
      configuredChatModel,
      configuredEmbedModel,
      numCtx,
      models: [],
      chatModels: [],
      embedModels: [],
      hasConfiguredChatModel: false,
      hasConfiguredEmbedModel: false,
      ragIndex,
      error: errMsg,
      guideLine: `Ollama chưa bật tại ${baseUrl} — hãy mở terminal chạy: ollama serve && ollama pull ${configuredChatModel}`,
    });
  }
}

