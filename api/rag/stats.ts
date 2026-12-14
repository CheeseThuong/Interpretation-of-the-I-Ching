import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { enforceApiSecurityGuard, sendSecureJson } from '../_lib/securityGuard.ts';
import { getRagIndexStatus, getRagManifest } from '../../src/lib/rag/retriever.ts';
import { isRunningOnVercel, resolveCloudAiConfig } from '../../src/lib/ai/cloudProvider.ts';

interface RuntimeModelStatus {
  ollamaOnline: boolean;
  cloudOnline: boolean;
  cloudProviderLabel?: string;
  baseUrl: string;
  generationModel: {
    configured: string;
    available: boolean;
    loadedInMemory: boolean;
    status: 'ready' | 'missing_model' | 'offline';
    runtime: 'cloud-ai' | 'local-ollama' | 'offline';
  };
  embeddingModel: {
    configured: string;
    available: boolean;
    loadedInMemory: boolean;
    status: 'ready' | 'missing_model' | 'offline';
  };
  retrievalMode: 'hybrid_active' | 'lexical_only_fallback';
}

async function probeRuntimeModels(
  req: IncomingMessage,
  genModel: string,
  embedModel: string,
  hasVectors: boolean,
): Promise<RuntimeModelStatus> {
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const onVercel = isRunningOnVercel();
  const cloudConfig = resolveCloudAiConfig(req);
  const skipLocalOllama = onVercel && /localhost|127\.0\.0\.1/.test(baseUrl);

  if (!skipLocalOllama) {
    try {
      const [tagsRes, psRes] = await Promise.all([
        fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(2000) }),
        fetch(`${baseUrl}/api/ps`, { signal: AbortSignal.timeout(2000) }).catch(() => null),
      ]);
      if (tagsRes.ok) {
        const tagsData = (await tagsRes.json()) as { models?: Array<{ name: string }> };
        const installed = (tagsData.models ?? []).map((m) => m.name);
        const psData = psRes && psRes.ok ? ((await psRes.json()) as { models?: Array<{ name: string }> }) : { models: [] };
        const loaded = (psData.models ?? []).map((m) => m.name);
        const hasModel = (list: string[], target: string) =>
          list.some((n) => n === target || n.startsWith(`${target}:`));

        const genAvail = hasModel(installed, genModel) || Boolean(cloudConfig);
        const embAvail = hasModel(installed, embedModel);

        return {
          ollamaOnline: true,
          cloudOnline: Boolean(cloudConfig),
          cloudProviderLabel: cloudConfig?.label,
          baseUrl,
          generationModel: {
            configured: hasModel(installed, genModel) ? genModel : (cloudConfig?.models[0] ?? genModel),
            available: genAvail,
            loadedInMemory: hasModel(loaded, genModel),
            status: genAvail ? 'ready' : 'missing_model',
            runtime: hasModel(installed, genModel) ? 'local-ollama' : cloudConfig ? 'cloud-ai' : 'offline',
          },
          embeddingModel: {
            configured: embedModel,
            available: embAvail,
            loadedInMemory: hasModel(loaded, embedModel),
            status: embAvail ? 'ready' : 'missing_model',
          },
          retrievalMode: hasVectors && embAvail ? 'hybrid_active' : 'lexical_only_fallback',
        };
      }
    } catch {
      // fall through to Cloud AI check
    }
  }

  if (cloudConfig) {
    return {
      ollamaOnline: false,
      cloudOnline: true,
      cloudProviderLabel: cloudConfig.label,
      baseUrl: `cloud://${cloudConfig.provider}`,
      generationModel: {
        configured: cloudConfig.models[0],
        available: true,
        loadedInMemory: true,
        status: 'ready',
        runtime: 'cloud-ai',
      },
      embeddingModel: {
        configured: embedModel,
        available: false,
        loadedInMemory: false,
        status: 'offline',
      },
      retrievalMode: 'lexical_only_fallback',
    };
  }

  return {
    ollamaOnline: false,
    cloudOnline: false,
    baseUrl: onVercel ? 'cloud://unconfigured' : baseUrl,
    generationModel: { configured: genModel, available: false, loadedInMemory: false, status: 'offline', runtime: 'offline' },
    embeddingModel: { configured: embedModel, available: false, loadedInMemory: false, status: 'offline' },
    retrievalMode: 'lexical_only_fallback',
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: 'rag_stats',
    tier: 'general',
  });
  if (!guard.ok) return;

  if (req.method !== 'GET') {
    sendSecureJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const [manifest, status] = await Promise.all([getRagManifest(), getRagIndexStatus()]);
    if (!manifest) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'RAG manifest not initialized. Run npm run rag:ingest first.' }));
      return;
    }

    const genModel = process.env.OLLAMA_CHAT_MODEL || 'qwen3:8b';
    const embedModel = manifest.embedModel || process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b';
    const runtime = await probeRuntimeModels(req, genModel, embedModel, Boolean(status.hasVectors));

    let upstreamPinned: unknown = null;
    try {
      const upRaw = await fs.readFile(
        path.join(process.cwd(), 'artifacts', 'rag', 'upstream_pinned_inventory.json'),
        'utf8',
      );
      upstreamPinned = JSON.parse(upRaw);
    } catch {
      upstreamPinned = null;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        status,
        manifest,
        runtime,
        upstreamPinned,
      }),
    );
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to load RAG stats',
      }),
    );
  }
}
