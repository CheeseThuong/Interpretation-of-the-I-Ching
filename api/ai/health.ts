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

function getOllamaCandidateUrls(rawBaseUrl: string): string[] {
  const cleaned = rawBaseUrl.replace(/\/+$/, '');
  if (cleaned.includes('localhost')) {
    // Prefer IPv4 127.0.0.1 first on Windows where Node `localhost` often resolves to IPv6 `::1`
    return [cleaned.replace('localhost', '127.0.0.1'), cleaned];
  }
  return [cleaned];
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

  const configuredUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const configuredChatModel = process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b';
  const configuredEmbedModel = process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b';
  const numCtx = Number(process.env.OLLAMA_NUM_CTX) || 8192;
  const ragIndex = await getRagIndexStatus();

  const isVercelCloud = Boolean(process.env.VERCEL) && /localhost|127\.0\.0\.1/.test(configuredUrl);

  if (!isVercelCloud) {
    for (const candidateUrl of getOllamaCandidateUrls(configuredUrl)) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2800);

        const resp = await fetch(`${candidateUrl}/api/tags`, {
          method: 'GET',
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (!resp.ok) continue;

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
          guideLine = `Model mặc định "${configuredChatModel}" chưa tải — đang dùng "${chatModels[0]}"`;
        }

        return sendJson(res, 200, {
          online: true,
          mode: 'local-ollama',
          baseUrl: candidateUrl,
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
      } catch {
        // Try next candidate URL
      }
    }
  }

  // Cloud AI Fallback (e.g. Vercel deployment with GROQ_API_KEY)
  if (process.env.GROQ_API_KEY) {
    const cloudModels = ['openai/gpt-oss-120b', 'qwen/qwen3-32b', 'llama-3.3-70b-versatile'];
    return sendJson(res, 200, {
      online: true,
      mode: 'cloud-ai',
      baseUrl: 'cloud://qwen-groq',
      configuredChatModel: cloudModels[0],
      configuredEmbedModel,
      numCtx,
      models: cloudModels.map((name) => ({
        name,
        size: 0,
        parameterSize: 'Cloud AI',
        isEmbedding: false,
      })),
      chatModels: cloudModels,
      embedModels: [],
      hasConfiguredChatModel: true,
      hasConfiguredEmbedModel: false,
      ragIndex,
    });
  }

  // Offline / Algorithmic-RAG Ready Mode
  return sendJson(res, 200, {
    online: false,
    mode: 'algorithmic-rag',
    baseUrl: configuredUrl,
    configuredChatModel,
    configuredEmbedModel,
    numCtx,
    models: [],
    chatModels: [],
    embedModels: [],
    hasConfiguredChatModel: false,
    hasConfiguredEmbedModel: false,
    ragIndex,
    error: `Chưa kết nối được Ollama tại ${configuredUrl}`,
    guideLine: `Chưa bật Ollama local — hệ thống sẵn sàng luận giải bằng Thuật Toán Chu Dịch & RAG Cổ Thư, hoặc chạy: ollama serve && ollama pull ${configuredChatModel}`,
  });
}
