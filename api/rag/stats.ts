import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRagIndexStatus, getRagManifest } from '../../src/lib/rag/retriever.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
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

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        status,
        manifest,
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

