import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FileText,
  Filter,
  Info,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CanonicalRagDocument,
  ClassicalRagChunk,
  EvidenceRole,
  RagIndexManifest,
  RagSearchResponse,
} from '../../types/rag';

const SAMPLE_QUERIES = [
  { label: 'Kinh Thi · Quan Thư', query: 'Kinh Thi 關雎' },
  { label: 'Thơ Đường · Lý Bạch', query: 'Thơ Đường Lý Bạch 静夜思' },
  { label: 'Đại Học · Tu Thân', query: 'Đại Học tu thân tề gia 明明德' },
  { label: 'Luận Ngữ · Quân Tử', query: 'Luận Ngữ quân tử 君子' },
  { label: 'Đệ Tử Quy · Hiếu Đễ', query: 'Đệ Tử Quy 入则孝' },
  { label: 'Cổ Văn · Sư Thuyết', query: 'Cổ Văn Quan Chỉ 师说' },
  { label: 'U Mộng Ảnh', query: 'U Mộng Ảnh 幽梦影' },
  { label: 'Chu Dịch · Thuần Càn', query: 'Chu Dịch Thuần Càn 元亨利贞' },
];

const EVIDENCE_ROLE_META: Record<
  EvidenceRole,
  { label: string; desc: string; badgeClass: string }
> = {
  DIRECT_RULE_SOURCE: {
    label: 'Nguồn Kinh Văn / Quy Tắc Trực Tiếp',
    desc: 'Kinh văn gốc trực tiếp thuộc bộ môn (Chu Dịch / Lục Hào).',
    badgeClass: 'bg-emerald-900/15 text-emerald-900 border-emerald-700/30 dark:bg-emerald-400/15 dark:text-emerald-200',
  },
  DOCTRINAL_SOURCE: {
    label: 'Nguồn Triết Lý & Đạo Lý',
    desc: 'Tứ Thư, Luận Ngữ, Đệ Tử Quy, Gia Huấn — bổ trợ lý luận, không dùng thay thuật toán an sao.',
    badgeClass: 'bg-amber-900/15 text-amber-900 border-amber-700/30 dark:bg-amber-400/15 dark:text-amber-200',
  },
  CULTURAL_CONTEXT: {
    label: 'Bối Cảnh Văn Hóa & Cổ Văn',
    desc: 'Cổ văn, bách khoa mông học, tiểu phẩm — bổ trợ bối cảnh lịch sử & văn hóa.',
    badgeClass: 'bg-stone-500/15 text-stone-800 border-stone-500/30 dark:bg-stone-400/15 dark:text-stone-200',
  },
  ILLUSTRATIVE_REFERENCE: {
    label: 'Thi Ca & Điển Tích Minh Họa',
    desc: 'Kinh Thi, Sở Từ, Đường Thi, Thiên Gia Thi — chỉ dùng minh họa văn học.',
    badgeClass: 'bg-rose-900/15 text-rose-900 border-rose-700/30 dark:bg-rose-400/15 dark:text-rose-200',
  },
  UNVERIFIED_SOURCE: {
    label: 'Chưa Xác Minh',
    desc: 'Nguồn chưa đủ provenance.',
    badgeClass: 'bg-red-900/15 text-red-900 border-red-700/30',
  },
};

interface DocumentDetailPayload {
  document: CanonicalRagDocument;
  chunks: ClassicalRagChunk[];
}

interface QwenExplainPayload {
  documentId: string;
  mode: 'translate' | 'explain';
  model: string;
  generatedAt: string;
  aiGenerated: true;
  reviewStatus: string;
  content: string;
  cached?: boolean;
}

const KnowledgeBaseExplorer: React.FC = () => {
  const [manifest, setManifest] = useState<RagIndexManifest | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Search Studio state
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState('');
  const [evidenceRole, setEvidenceRole] = useState<string>('');
  const [tier, setTier] = useState<string>('');
  const [page, setPage] = useState(1);
  const [searchResp, setSearchResp] = useState<RagSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  // Document Reader & Qwen Explain state
  const [selectedDoc, setSelectedDoc] = useState<DocumentDetailPayload | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [aiResult, setAiResult] = useState<QwenExplainPayload | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/rag/stats')
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: { manifest: RagIndexManifest }) => {
        if (active) setManifest(data.manifest);
      })
      .catch((err) => {
        if (active) setStatsError(err instanceof Error ? err.message : 'Không tải được thống kê RAG');
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runSearch = useCallback(
    async (opts?: { q?: string; col?: string; role?: string; t?: string; p?: number }) => {
      const qVal = opts?.q !== undefined ? opts.q : query;
      const colVal = opts?.col !== undefined ? opts.col : collection;
      const roleVal = opts?.role !== undefined ? opts.role : evidenceRole;
      const tierVal = opts?.t !== undefined ? opts.t : tier;
      const pageVal = opts?.p !== undefined ? opts.p : page;

      setSearching(true);
      setSearchError(null);
      try {
        const params = new URLSearchParams();
        if (qVal.trim()) params.set('q', qVal.trim());
        if (colVal) params.set('collection', colVal);
        if (roleVal) params.set('evidenceRole', roleVal);
        if (tierVal) params.set('tier', tierVal);
        params.set('page', String(pageVal));
        params.set('pageSize', '10');
        params.set('profile', 'deep');

        const res = await fetch(`/api/rag/search?${params.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as RagSearchResponse;
        setSearchResp(data);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Lỗi tìm kiếm kho cổ thư');
      } finally {
        setSearching(false);
      }
    },
    [query, collection, evidenceRole, tier, page],
  );

  // Initial browse load (paginated, page 1 only)
  useEffect(() => {
    let active = true;
    fetch('/api/rag/search?page=1&pageSize=10&profile=deep')
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: RagSearchResponse) => {
        if (active) setSearchResp(data);
      })
      .catch((err) => {
        if (active) setSearchError(err instanceof Error ? err.message : 'Lỗi tải danh sách cổ thư');
      });
    return () => {
      active = false;
    };
  }, []);

  const openDocument = async (parentDocId: string) => {
    setDocLoading(true);
    setAiResult(null);
    setAiError(null);
    try {
      const res = await fetch(`/api/rag/search?docId=${encodeURIComponent(parentDocId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as DocumentDetailPayload;
      setSelectedDoc(data);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Không tải được chi tiết tác phẩm');
    } finally {
      setDocLoading(false);
    }
  };

  const triggerQwenExplain = async (mode: 'translate' | 'explain') => {
    if (!selectedDoc) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/rag/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: selectedDoc.document.document_id,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setAiResult(data as QwenExplainPayload);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Không kết nối được Qwen AI');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section className="mx-auto w-[min(var(--container),calc(100%-32px))] max-w-full space-y-6 overflow-x-hidden py-8">
      {/* Header */}
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#345B50]/30 bg-[#345B50]/10 px-3 py-1 text-xs font-medium text-[#345B50] dark:border-emerald-400/30 dark:text-emerald-300">
              <Database className="h-3.5 w-3.5" />
              Kho Cổ Thư RAG · Hybrid Retrieval V2
            </div>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl break-words">
              Thư Viện Cổ Thư &amp; Nguồn Kiểm Chứng
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-[var(--ink-muted)] break-words">
              Tra cứu xuyên ngôn ngữ Việt – Hán Việt – Hán văn giản/phồn thể trên toàn bộ kho cổ thư nội bộ
              và bộ dữ liệu <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">chinese-poetry</code> cục bộ.
              Mọi trích dẫn đều truy vết tới commit, đường dẫn tệp, con trỏ bản ghi và vai trò bằng chứng rõ ràng.
            </p>
          </div>
          {manifest?.sourceCommit && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-xs text-[var(--ink-muted)]">
              <div>
                Snapshot commit:{' '}
                <code className="font-mono text-[var(--ink)]">{manifest.sourceCommit.slice(0, 10)}</code>
              </div>
              <div>
                Parser v{manifest.parserVersion} · Chunking v{manifest.chunkingVersion}
              </div>
            </div>
          )}
        </div>

        {/* Separated Coverage Metrics (Never conflate files/records/docs/chunks/vectors) */}
        {statsLoading ? (
          <div className="mt-5 flex items-center gap-2 text-sm text-[var(--ink-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải chỉ số độ bao phủ kho cổ thư...
          </div>
        ) : statsError ? (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700">
            {statsError}
          </div>
        ) : manifest ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Tệp hợp lệ
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-[var(--ink)]">
                  {manifest.eligibleContentFiles}
                  <span className="text-xs font-normal text-[var(--ink-muted)]">
                    /{manifest.totalFilesScanned} quét
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Loại trừ {manifest.excludedFiles} tệp hệ thống
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Tác phẩm chuẩn
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-[var(--ink)]">
                  {(manifest.canonicalDocumentCount ?? 0).toLocaleString('vi-VN')}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Từ {(manifest.rawRecordsParsed ?? 0).toLocaleString('vi-VN')} bản ghi thô
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Phân đoạn (Chunks)
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-[#345B50] dark:text-emerald-300">
                  {manifest.chunkCount.toLocaleString('vi-VN')}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {manifest.ichingCoreCount} Chu Dịch + {manifest.classicalRefCount} Cổ thư
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Trùng lặp / Dị bản
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-[var(--ink)]">
                  {manifest.exactDuplicatesMerged ?? 0}{' '}
                  <span className="text-xs font-normal text-[var(--ink-muted)]">
                    / {manifest.editionVariantsLinked ?? 0} dị bản
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Hợp nhất vào alias, không xóa
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Chỉ mục Lexical (BM25)
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  {(manifest.lexicalIndexedChunks ?? manifest.chunkCount).toLocaleString('vi-VN')}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">100% bao phủ toàn văn</div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Vector Embeddings
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-amber-700 dark:text-amber-400">
                  {(manifest.vectorEmbeddedChunks ?? 0).toLocaleString('vi-VN')}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Chờ xử lý: {(manifest.pendingEmbeddingChunks ?? manifest.chunkCount).toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            {/* Dataset breakdown pills */}
            {manifest.datasets && manifest.datasets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCollection('');
                    setPage(1);
                    void runSearch({ col: '', p: 1 });
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    collection === ''
                      ? 'border-[#345B50] bg-[#345B50] text-white'
                      : 'border-[var(--border)] bg-[var(--paper)] text-[var(--ink)] hover:border-[#345B50]/60'
                  }`}
                >
                  Tất cả ({manifest.canonicalDocumentCount})
                </button>
                {manifest.datasets.map((ds) => (
                  <button
                    key={ds.dataset}
                    type="button"
                    onClick={() => {
                      setCollection(ds.dataset);
                      setPage(1);
                      void runSearch({ col: ds.dataset, p: 1 });
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                      collection === ds.dataset
                        ? 'border-[#345B50] bg-[#345B50] text-white'
                        : 'border-[var(--border)] bg-[var(--paper)] text-[var(--ink)] hover:border-[#345B50]/60'
                    }`}
                  >
                    <span className="font-medium">{ds.collection_vi}</span>{' '}
                    <span className="opacity-75">
                      ({ds.canonical_documents} tác phẩm · {ds.chunks_created} đoạn)
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Honest note on unmaterialized upstream Tier 3 collections */}
            {manifest.unmaterializedUpstreamCollections &&
              manifest.unmaterializedUpstreamCollections.length > 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-600/25 bg-amber-500/5 px-3.5 py-2.5 text-xs text-[var(--ink-muted)]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <span className="min-w-0 break-words">
                    <strong>Trạng thái bản clone cục bộ (sparse-checkout):</strong> 6 thư mục nội dung hiện hữu
                    (20 tệp JSON) đã được nạp 100%. Các bộ Tier 3 upstream chưa checkout về đĩa cục bộ:{' '}
                    <code className="break-all text-[11px]">
                      {manifest.unmaterializedUpstreamCollections.join(', ')}
                    </code>
                    . Parser Tier 3 đã sẵn sàng tự động nhận diện khi người dùng đồng bộ thêm.
                  </span>
                </div>
              )}
          </div>
        ) : null}
      </header>

      {/* Search Studio Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            void runSearch({ p: 1 });
          }}
          className="flex flex-col gap-3 md:flex-row md:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bằng tiếng Việt, Hán Việt, Hán văn giản/phồn thể, tác giả hoặc cụm từ chính xác..."
              style={{ paddingLeft: '2.5rem' }}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] py-2.5 pr-4 text-sm text-[var(--ink)] outline-none focus:border-[#345B50]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Lọc vai trò bằng chứng"
              value={evidenceRole}
              onChange={(e) => {
                setEvidenceRole(e.target.value);
                setPage(1);
                void runSearch({ role: e.target.value, p: 1 });
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]"
            >
              <option value="">Mọi vai trò nguồn</option>
              <option value="DIRECT_RULE_SOURCE">Kinh văn / Quy tắc trực tiếp</option>
              <option value="DOCTRINAL_SOURCE">Triết lý &amp; Đạo lý</option>
              <option value="CULTURAL_CONTEXT">Bối cảnh văn hóa</option>
              <option value="ILLUSTRATIVE_REFERENCE">Thi ca minh họa</option>
            </select>

            <select
              aria-label="Lọc tầng ưu tiên"
              value={tier}
              onChange={(e) => {
                setTier(e.target.value);
                setPage(1);
                void runSearch({ t: e.target.value, p: 1 });
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]"
            >
              <option value="">Mọi tầng (Tier)</option>
              <option value="1">Tier 1 — Kinh điển cốt lõi</option>
              <option value="2">Tier 2 — Cổ văn &amp; Mông học</option>
            </select>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-2 rounded-xl bg-[#345B50] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a4a41] disabled:opacity-60"
            >
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Tra cứu
            </button>
          </div>
        </form>

        {/* Quick sample chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 inline-flex items-center gap-1 text-[var(--ink-muted)]">
            <Filter className="h-3.5 w-3.5" /> Gợi ý:
          </span>
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq.label}
              type="button"
              onClick={() => {
                setQuery(sq.query);
                setPage(1);
                void runSearch({ q: sq.query, p: 1 });
              }}
              className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-[11px] text-[var(--ink)] hover:border-[var(--accent)]/60"
            >
              {sq.label}
            </button>
          ))}
        </div>

        {/* Trace & Result Summary Bar */}
        {searchResp && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)]">
            <div>
              Tìm thấy <strong className="text-[var(--ink)]">{searchResp.totalMatches.toLocaleString('vi-VN')}</strong>{' '}
              tác phẩm phù hợp · Trang {searchResp.page}/{Math.max(1, searchResp.totalPages)} · Độ trễ{' '}
              <span className="font-mono">{searchResp.trace.latencyMs}ms</span>
            </div>
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] text-[var(--ink)] hover:bg-black/5"
            >
              <Info className="h-3.5 w-3.5" />
              {showTrace ? 'Ẩn dấu vết truy xuất (Trace)' : 'Xem dấu vết truy xuất (Trace)'}
            </button>
          </div>
        )}

        {showTrace && searchResp && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3.5 font-mono text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>
              Ngôn ngữ phát hiện: <strong className="text-[var(--ink)]">{searchResp.trace.detectedLanguage}</strong> | Kênh
              RRF: <strong className="text-[var(--ink)]">{searchResp.trace.channelsUsed.join(' + ') || 'none'}</strong> |
              Vector active: <strong>{String(searchResp.trace.vectorSearchActive)}</strong>
            </div>
            <div>
              Miền định tuyến: {searchResp.trace.routedDomains.join(', ')}
            </div>
            <div>
              Miền loại trừ (Tarot OFF):{' '}
              <strong className="text-rose-700 dark:text-rose-400">
                {searchResp.trace.excludedDomains.join(', ') || 'none'}
              </strong>
            </div>
            {searchResp.trace.expandedTerms.length > 0 && (
              <div>Mở rộng Việt→Hán: {searchResp.trace.expandedTerms.slice(0, 14).join(' · ')}</div>
            )}
            <div>
              Ứng viên: exact={searchResp.trace.candidateCounts.exact}, lexical={searchResp.trace.candidateCounts.lexical},
              dense={searchResp.trace.candidateCounts.dense}, fused={searchResp.trace.candidateCounts.fused}, deduped=
              {searchResp.trace.candidateCounts.deduped}
            </div>
          </div>
        )}
      </div>

      {searchError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-700">
          {searchError}
        </div>
      )}

      {/* Results + Document Reader Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Paginated Search Results */}
        <div className="space-y-3 lg:col-span-7">
          {searching && !searchResp ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
              <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" /> Đang truy xuất kho cổ thư...
            </div>
          ) : searchResp && searchResp.items.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
              <BookOpen className="mx-auto h-7 w-7 text-[var(--ink-muted)]" />
              <div className="font-medium text-[var(--ink)]">Không tìm thấy nguồn phù hợp</div>
              <p className="text-xs text-[var(--ink-muted)]">
                Thử đổi từ khóa tiếng Việt / Hán tự hoặc bỏ bộ lọc. Lưu ý: nguồn Tarot hiện đang bị tắt theo cấu hình hệ thống.
              </p>
            </div>
          ) : (
            searchResp?.items.map((item) => {
              const role: EvidenceRole = item.evidence_role ?? 'CULTURAL_CONTEXT';
              const roleMeta = EVIDENCE_ROLE_META[role];
              const isSelected = selectedDoc?.document.document_id === item.parent_doc_id;
              return (
                <article
                  key={item.id}
                  onClick={() => {
                    if (item.parent_doc_id) void openDocument(item.parent_doc_id);
                  }}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-[#345B50] bg-[#345B50]/5 shadow-sm'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:border-[#345B50]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#345B50] dark:text-emerald-300">
                        {item.source_book}
                        {item.author ? ` · ${item.author}` : ''}
                        {item.dynasty ? ` (${item.dynasty})` : ''}
                      </div>
                      <h3 className="mt-0.5 font-serif text-base font-semibold text-[var(--ink)]">
                        {item.title}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.label}
                    </span>
                  </div>

                  <p className="mt-2.5 line-clamp-3 whitespace-pre-line font-serif text-sm leading-relaxed text-[var(--ink)]">
                    {item.content_zh}
                  </p>
                  {item.content_vi && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--ink-muted)]">{item.content_vi}</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60 pt-2 text-[11px] text-[var(--ink-muted)]">
                    <span className="font-mono">
                      {item.source_path} · {item.source_record_pointer}
                    </span>
                    <div className="flex items-center gap-2">
                      {item.matchReason && (
                        <span className="rounded bg-black/5 px-1.5 py-0.5">{item.matchReason}</span>
                      )}
                      {item.source_aliases && item.source_aliases.length > 0 && (
                        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-800 dark:text-amber-300">
                          +{item.source_aliases.length} tuyển tập đồng nhất
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}

          {/* Server-side Pagination */}
          {searchResp && searchResp.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
              <button
                type="button"
                disabled={page <= 1 || searching}
                onClick={() => {
                  const next = Math.max(1, page - 1);
                  setPage(next);
                  void runSearch({ p: next });
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Trang trước
              </button>
              <span className="text-[var(--ink-muted)]">
                Trang <strong className="text-[var(--ink)]">{searchResp.page}</strong> / {searchResp.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= searchResp.totalPages || searching}
                onClick={() => {
                  const next = Math.min(searchResp.totalPages, page + 1);
                  setPage(next);
                  void runSearch({ p: next });
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 disabled:opacity-40"
              >
                Trang sau <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Document Reader & Source Inspector */}
        <aside className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            {docLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--ink-muted)]">
                <Loader2 className="h-5 w-5 animate-spin" /> Đang mở nguyên văn &amp; nguồn kiểm chứng...
              </div>
            ) : !selectedDoc ? (
              <div className="py-12 text-center space-y-2">
                <FileText className="mx-auto h-8 w-8 text-[var(--ink-muted)] opacity-60" />
                <div className="font-serif text-base font-medium text-[var(--ink)]">
                  Trình Đọc Cổ Thư &amp; Kiểm Định Nguồn
                </div>
                <p className="mx-auto max-w-xs text-xs leading-relaxed text-[var(--ink-muted)]">
                  Chọn bất kỳ tác phẩm nào ở danh sách bên trái để đọc toàn bộ nguyên văn, xem mã truy vết
                  GitHub snapshot, vai trò bằng chứng và yêu cầu Qwen AI dịch/giải nghĩa tại chỗ.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#345B50] dark:text-emerald-300">
                      {selectedDoc.document.collection_vi}
                      {selectedDoc.document.author_original ? ` · ${selectedDoc.document.author_original}` : ''}
                    </div>
                    <h2 className="mt-0.5 font-serif text-lg font-semibold text-[var(--ink)]">
                      {selectedDoc.document.work_title_vi ?? selectedDoc.document.work_title_original}
                    </h2>
                    <div className="text-xs text-[var(--ink-muted)]">
                      Nguyên đề: {selectedDoc.document.work_title_original}
                      {selectedDoc.document.dynasty ? ` · Triều đại: ${selectedDoc.document.dynasty}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Đóng trình đọc"
                    onClick={() => setSelectedDoc(null)}
                    className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-black/5"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Evidence Role Notice */}
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    EVIDENCE_ROLE_META[selectedDoc.document.evidence_role].badgeClass
                  }`}
                >
                  <div className="font-semibold">
                    {EVIDENCE_ROLE_META[selectedDoc.document.evidence_role].label} (
                    {selectedDoc.document.evidence_role})
                  </div>
                  <div className="mt-0.5 opacity-90">
                    {EVIDENCE_ROLE_META[selectedDoc.document.evidence_role].desc}
                  </div>
                </div>

                {/* Full Original Text (NEVER overwritten by normalized_text) */}
                <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--paper)] p-4">
                  <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    Nguyên văn ({selectedDoc.document.paragraph_count} đoạn · {selectedDoc.chunks.length} phân đoạn chỉ mục)
                  </div>
                  <div className="whitespace-pre-line font-serif text-sm leading-7 text-[var(--ink)]">
                    {selectedDoc.document.original_text}
                  </div>
                </div>

                {selectedDoc.document.translation_vi && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3.5 text-xs leading-relaxed text-[var(--ink)]">
                    <div className="mb-1 font-semibold text-[var(--accent)]">
                      Bản dịch đã hiệu đính ({selectedDoc.document.translation_status})
                    </div>
                    <div className="whitespace-pre-line">{selectedDoc.document.translation_vi}</div>
                  </div>
                )}

                {/* On-Demand Qwen AI Translate / Explain */}
                <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Học giả Qwen AI (Dịch &amp; Giải nghĩa theo yêu cầu)
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void triggerQwenExplain('translate')}
                        className="rounded-lg border border-[#345B50]/40 bg-[#345B50]/10 px-2.5 py-1 text-[11px] font-medium text-[#345B50] hover:bg-[#345B50]/20 disabled:opacity-50 dark:text-emerald-300"
                      >
                        Phiên âm &amp; Dịch nghĩa
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void triggerQwenExplain('explain')}
                        className="rounded-lg bg-[#345B50] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2a4a41] disabled:opacity-50"
                      >
                        Giải thích triết lý
                      </button>
                    </div>
                  </div>

                  {aiLoading && (
                    <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang gọi Qwen cục bộ...
                    </div>
                  )}
                  {aiError && (
                    <div className="flex items-start gap-1.5 text-xs text-red-700">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {aiError}
                    </div>
                  )}
                  {aiResult && (
                    <div className="space-y-2 border-t border-[var(--border)] pt-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-amber-800 dark:text-amber-300">
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-medium">
                          AI-generated ({aiResult.model}) · Chưa kiểm duyệt học thuật thủ công
                        </span>
                        <span>{aiResult.cached ? 'Từ bộ nhớ đệm' : 'Mới tạo'}</span>
                      </div>
                      <div className="max-h-56 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[var(--ink)]">
                        {aiResult.content}
                      </div>
                    </div>
                  )}
                </div>

                {/* Source Provenance Inspector */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3.5 text-[11px] space-y-1.5">
                  <div className="font-semibold text-[var(--ink)]">Truy vết nguồn gốc (Provenance)</div>
                  <div className="font-mono text-[var(--ink-muted)] break-all">
                    <div>ID: {selectedDoc.document.document_id}</div>
                    <div>File: {selectedDoc.document.source_path}</div>
                    <div>Pointer: {selectedDoc.document.source_record_pointer}</div>
                    <div>Commit: {selectedDoc.document.source_commit}</div>
                    <div>SHA-256: {selectedDoc.document.content_hash.slice(0, 24)}…</div>
                    <div>License: {selectedDoc.document.license}</div>
                    {selectedDoc.document.edition_group && (
                      <div>
                        Nhóm dị bản: {selectedDoc.document.edition_group} ({selectedDoc.document.source_edition})
                      </div>
                    )}
                  </div>
                  {selectedDoc.document.source_aliases && selectedDoc.document.source_aliases.length > 0 && (
                    <div className="border-t border-[var(--border)] pt-1.5 text-[var(--ink-muted)]">
                      <strong>Bản trùng đã hợp nhất:</strong>{' '}
                      {selectedDoc.document.source_aliases
                        .map((a) => `${a.collection} (${a.source_path} ${a.source_record_pointer})`)
                        .join('; ')}
                    </div>
                  )}
                  {selectedDoc.document.source_url.startsWith('http') && (
                    <a
                      href={selectedDoc.document.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 pt-1 font-medium text-[var(--accent)] hover:underline"
                    >
                      Mở tệp nguồn tại GitHub snapshot <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};

export default KnowledgeBaseExplorer;
