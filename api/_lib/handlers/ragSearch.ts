import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  enforceApiSecurityGuard,
  readBoundedJsonBody,
  sendSecureJson,
} from '../securityGuard.js';
import {
  getRagDocumentById,
  searchRagCorpus,
  type RagSearchOptions,
} from '../../../src/lib/rag/retriever.js';
import type { EvidenceRole, RagDomain } from '../../../src/types/rag.js';

function parseQueryParams(urlStr: string | undefined): URLSearchParams {
  if (!urlStr) return new URLSearchParams();
  const qIdx = urlStr.indexOf('?');
  return new URLSearchParams(qIdx >= 0 ? urlStr.slice(qIdx + 1) : '');
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  const guard = await enforceApiSecurityGuard(req, res, {
    namespace: 'rag_search',
    tier: 'general',
  });
  if (!guard.ok) return;

  if (req.method !== 'GET' && req.method !== 'POST') {
    sendSecureJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const qp = parseQueryParams(req.url);

    // Document Reader endpoint: GET /api/rag/search?docId=doc_...
    const docId = qp.get('docId');
    if (docId) {
      const detail = await getRagDocumentById(docId);
      if (!detail) {
        sendSecureJson(res, 404, { error: 'Không tìm thấy tài liệu yêu cầu.' });
        return;
      }
      sendSecureJson(res, 200, detail);
      return;
    }

    let body: Record<string, unknown> = {};
    if (req.method === 'POST') {
      const parsed = await readBoundedJsonBody(req, res, 32 * 1024);
      if (!parsed.ok) return;
      body = parsed.body;
    }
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
      palace: getStr('palace'),
      star: getStr('star'),
      brightness: getStr('brightness'),
      ziweiCategory: getStr('ziweiCategory') ?? getStr('ziwei_category'),
      formation: getStr('formation'),
      flyingStar: getStr('flyingStar') ?? getStr('flying_star'),
      annualStar: getStr('annualStar') ?? getStr('annual_star'),
      domainGroup: getStr('domainGroup') ?? getStr('domain_group'),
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

