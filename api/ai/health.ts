import type { IncomingMessage, ServerResponse } from 'node:http';
import { isOllamaHttpEnabled, isRemoteAiEnabled } from '../../src/config/features.ts';
import { getRagIndexStatus } from '../../src/lib/rag/retriever.ts';
import { isRunningOnVercel, resolveCloudAiConfig } from '../../src/lib/ai/cloudProvider.ts';
import type { OllamaHealthResponse, OllamaModelInfo } from '../../src/types/rag.ts';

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

  const remoteEnabled = isRemoteAiEnabled();
  const ollamaEnabled = isOllamaHttpEnabled();

  if (!remoteEnabled && !ollamaEnabled) {
    return sendJson(res, 200, {
      online: false,
      mode: 'algorithmic-rag',
      baseUrl: 'browser://webgpu-local',
      configuredChatModel: 'Qwen3-4B-q4f16_1-MLC',
      configuredEmbedModel: 'lexical-only-local',
      numCtx: 4096,
      models: [],
      chatModels: [],
      embedModels: [],
      hasConfiguredChatModel: false,
      hasConfiguredEmbedModel: false,
      ragIndex,
      guideLine:
        'Chế độ V5 Zero Remote API đang bật: suy luận AI chạy trực tiếp trong trình duyệt (WebGPU/WebLLM) và truy xuất cổ thư cục bộ qua IndexedDB.',
    });
  }

  const onVercel = isRunningOnVercel();
  const cloudConfig = remoteEnabled ? resolveCloudAiConfig(req) : null;

  // Prioritize Cloud Qwen AI whenever a cloud API key (Vercel env, .env.local, or BYOK) is configured!
  if (cloudConfig) {
    return sendJson(res, 200, {
      online: true,
      mode: 'cloud-ai',
      baseUrl: `cloud://${cloudConfig.provider}`,
      configuredChatModel: cloudConfig.models[0],
      configuredEmbedModel,
      numCtx,
      models: cloudConfig.models.map((name) => ({
        name,
        size: 0,
        parameterSize: cloudConfig.label,
        isEmbedding: false,
      })),
      chatModels: cloudConfig.models,
      embedModels: [],
      hasConfiguredChatModel: true,
      hasConfiguredEmbedModel: false,
      ragIndex,
      guideLine: `Đang kết nối trực tiếp ${cloudConfig.label} trên đám mây Vercel.`,
    });
  }

  const skipLocalOllama = !ollamaEnabled || (onVercel && /localhost|127\.0\.0\.1/.test(configuredUrl));

  if (!skipLocalOllama) {
    for (const candidateUrl of getOllamaCandidateUrls(configuredUrl)) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);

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

  // Cloud AI Fallback when local Ollama is not running
  if (cloudConfig) {
    return sendJson(res, 200, {
      online: true,
      mode: 'cloud-ai',
      baseUrl: `cloud://${cloudConfig.provider}`,
      configuredChatModel: cloudConfig.models[0],
      configuredEmbedModel,
      numCtx,
      models: cloudConfig.models.map((name) => ({
        name,
        size: 0,
        parameterSize: cloudConfig.label,
        isEmbedding: false,
      })),
      chatModels: cloudConfig.models,
      embedModels: [],
      hasConfiguredChatModel: true,
      hasConfiguredEmbedModel: false,
      ragIndex,
      guideLine: `Đang kết nối ${cloudConfig.label} (chạy trực tiếp trên web, không cần Ollama local).`,
    });
  }

  // Offline / Algorithmic-RAG Ready Mode
  return sendJson(res, 200, {
    online: false,
    mode: 'algorithmic-rag',
    baseUrl: onVercel ? 'cloud://unconfigured' : configuredUrl,
    configuredChatModel,
    configuredEmbedModel,
    numCtx,
    models: [],
    chatModels: [],
    embedModels: [],
    hasConfiguredChatModel: false,
    hasConfiguredEmbedModel: false,
    ragIndex,
    error: onVercel
      ? 'Chưa cấu hình biến môi trường Cloud AI (GROQ_API_KEY / QWEN_API_KEY / OPENROUTER_API_KEY) trên Vercel.'
      : `Chưa kết nối được Ollama tại ${configuredUrl}`,
    guideLine: onVercel
      ? 'Thêm GROQ_API_KEY hoặc QWEN_API_KEY trong Vercel Environment Variables (hoặc nhập khóa cá nhân tại nút Cấu Hình AI trên thanh điều hướng) để bật Qwen Cloud trực tiếp.'
      : 'Chưa bật Ollama local — hệ thống sẵn sàng luận giải bằng Thuật Toán & RAG Cổ Thư, hoặc cấu hình Cloud AI để chạy trực tiếp trên web.',
  });
}
