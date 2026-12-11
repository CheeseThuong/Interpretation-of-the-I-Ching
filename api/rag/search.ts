import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getRagDocumentById,
  searchRagCorpus,
  type RagSearchOptions,
} from '../../src/lib/rag/retriever.ts';
import type { EvidenceRole, RagDomain } from '../../src/types/rag.ts';

function parseQueryParams(urlStr: string | undefined): URLSearchParams {
  if (!urlStr) return new URLSearchParams();
  const qIdx = urlStr.indexOf('?');
  return new URLSearchParams(qIdx >= 0 ? urlStr.slice(qIdx + 1) : '');
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const qp = parseQueryParams(req.url);

    // Document Reader endpoint: GET /api/rag/search?docId=doc_...
    const docId = qp.get('docId');
    if (docId) {
      const detail = await getRagDocumentById(docId);
      if (!detail) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: `Không tìm thấy tài liệu: ${docId}` }));
        return;
      }
      res.statusCode = 200;
      res.end(JSON.stringify(detail));
      return;
    }

    const body = req.method === 'POST' ? await readJsonBody(req) : {};
    const getStr = (k: string): string | undefined => {
      const v = body[k] ?? qp.get(k);
      return typeof v === 'string' && v.trim() ? v.trim() : undefined;
    };
    const getNum = (k: string): number | undefined => {
      const v = body[k] ?? qp.get(k);
      if (v === undefined || v === null || v === '') return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const options: RagSearchOptions = {
      query: getStr('q') ?? getStr('query') ?? '',
      module: getStr('module') as RagSearchOptions['module'],
      profile: (getStr('profile') as RagSearchOptions['profile']) ?? 'deep',
      retrievalMode: getStr('retrievalMode') as RagSearchOptions['retrievalMode'],
      collection: getStr('collection'),
      domain: getStr('domain') as RagDomain | undefined,
      evidenceRole: getStr('evidenceRole') as EvidenceRole | undefined,
      dynasty: getStr('dynasty'),
      author: getStr('author'),
      tier: getNum('tier'),
      page: getNum('page') ?? 1,
      pageSize: getNum('pageSize') ?? 12,
      dedupeByDocument: getStr('dedupeByDocument') !== 'false',
      includeParentContext: getStr('includeParentContext') === 'true',
    };

    const result = await searchRagCorpus(options);
    res.statusCode = 200;
    res.end(JSON.stringify(result));
  } catch (err) {
    res.statusCode = 500;
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Lỗi truy vấn kho cổ thư.',
      }),
    );
  }
}

