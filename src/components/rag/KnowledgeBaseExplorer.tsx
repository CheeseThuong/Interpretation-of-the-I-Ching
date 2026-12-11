import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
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
import { getCloudAiRequestHeaders } from '@/lib/ai/clientCloudSettings';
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
    label: 'Nguồn Kinh Văn Trực Tiếp',
    desc: 'Kinh văn gốc trực tiếp thuộc bộ môn (Chu Dịch / Lục Hào).',
    badgeClass:
      'border-emerald-700/30 bg-emerald-500/10 text-emerald-900 dark:border-emerald-400/30 dark:text-emerald-200',
  },
  DOCTRINAL_SOURCE: {
    label: 'Triết Lý & Đạo Lý',
    desc: 'Tứ Thư, Luận Ngữ, Đệ Tử Quy, Gia Huấn — bổ trợ lý luận, không dùng thay thuật toán an sao.',
    badgeClass:
      'border-amber-700/30 bg-amber-500/10 text-amber-900 dark:border-amber-400/30 dark:text-amber-200',
  },
  CULTURAL_CONTEXT: {
    label: 'Bối Cảnh Văn Hóa',
    desc: 'Cổ văn, bách khoa mông học, tiểu phẩm — bổ trợ bối cảnh lịch sử & văn hóa.',
    badgeClass:
      'border-border bg-card-soft text-foreground',
  },
  ILLUSTRATIVE_REFERENCE: {
    label: 'Thi Ca Minh Họa',
    desc: 'Kinh Thi, Sở Từ, Đường Thi, Thiên Gia Thi — chỉ dùng minh họa văn học.',
    badgeClass:
      'border-rose-800/30 bg-rose-500/10 text-rose-900 dark:border-rose-400/30 dark:text-rose-200',
  },
  UNVERIFIED_SOURCE: {
    label: 'Chưa Xác Minh',
    desc: 'Nguồn chưa đủ provenance.',
    badgeClass: 'border-destructive/30 bg-destructive/10 text-destructive',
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
  engine?: 'cloud-ai' | 'local-ollama';
  generatedAt: string;
  aiGenerated: true;
  reviewStatus: string;
  content: string;
  cached?: boolean;
}

interface RuntimeStatusInfo {
  ollamaOnline: boolean;
  cloudOnline?: boolean;
  cloudProviderLabel?: string;
  baseUrl: string;
  generationModel: {
    configured: string;
    available: boolean;
    loadedInMemory: boolean;
    status: 'ready' | 'missing_model' | 'offline';
    runtime?: 'cloud-ai' | 'local-ollama' | 'offline';
  };
  embeddingModel: {
    configured: string;
    available: boolean;
    loadedInMemory: boolean;
    status: 'ready' | 'missing_model' | 'offline';
  };
  retrievalMode: 'hybrid_active' | 'lexical_only_fallback';
}

const KnowledgeBaseExplorer: React.FC = () => {
  const [manifest, setManifest] = useState<RagIndexManifest | null>(null);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatusInfo | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Search Studio state
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState('');
  const [evidenceRole, setEvidenceRole] = useState<string>('');
  const [tier, setTier] = useState<string>('');
  const [retrievalMode, setRetrievalMode] = useState<'hybrid' | 'lexical_only' | 'dense_only'>('hybrid');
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
    const fetchStats = () => {
      fetch('/api/rag/stats', {
        headers: getCloudAiRequestHeaders(),
        cache: 'no-store',
      })
        .then(async (r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return (await r.json()) as {
            manifest: RagIndexManifest;
            runtime?: RuntimeStatusInfo;
          };
        })
        .then((data) => {
          if (!active) return;
          setManifest(data.manifest);
          if (data.runtime) setRuntimeStatus(data.runtime);
          setStatsError(null);
        })
        .catch((err) => {
          if (!active) return;
          setStatsError(err instanceof Error ? err.message : 'Không tải được thống kê RAG');
        })
        .finally(() => {
          if (active) setStatsLoading(false);
        });
    };
    fetchStats();
    window.addEventListener('chudich-ai-settings-changed', fetchStats);
    return () => {
      active = false;
      window.removeEventListener('chudich-ai-settings-changed', fetchStats);
    };
  }, []);

  const runSearch = useCallback(
    async (opts?: {
      q?: string;
      col?: string;
      role?: string;
      t?: string;
      mode?: 'hybrid' | 'lexical_only' | 'dense_only';
      p?: number;
    }) => {
      const qVal = opts?.q !== undefined ? opts.q : query;
      const colVal = opts?.col !== undefined ? opts.col : collection;
      const roleVal = opts?.role !== undefined ? opts.role : evidenceRole;
      const tierVal = opts?.t !== undefined ? opts.t : tier;
      const modeVal = opts?.mode !== undefined ? opts.mode : retrievalMode;
      const pageVal = opts?.p !== undefined ? opts.p : page;

      setSearching(true);
      setSearchError(null);
      try {
        const params = new URLSearchParams();
        if (qVal.trim()) params.set('q', qVal.trim());
        if (colVal) params.set('collection', colVal);
        if (roleVal) params.set('evidenceRole', roleVal);
        if (tierVal) params.set('tier', tierVal);
        params.set('retrievalMode', modeVal);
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
    [query, collection, evidenceRole, tier, retrievalMode, page],
  );

  // Initial paginated browse load (page 1 only)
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
        headers: { 'Content-Type': 'application/json', ...getCloudAiRequestHeaders() },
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
    <section className="mx-auto w-[min(var(--container),calc(100%-24px))] max-w-full space-y-6 py-7 sm:w-[min(var(--container),calc(100%-32px))] sm:py-9">
      {/* Header */}
      <header className="oriental-card p-5 sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Database className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Kho Cổ Thư RAG · Hybrid Retrieval</span>
            </div>
            <h1 className="m-0 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Thư Viện Cổ Thư &amp; Nguồn Kiểm Chứng
            </h1>
            <p className="m-0 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Tra cứu xuyên ngôn ngữ Việt – Hán Việt – Hán văn giản/phồn thể trên toàn bộ kho Chu Dịch
              và tuyển tập cổ thư <code className="rounded bg-card-soft px-1.5 py-0.5 text-xs text-foreground">chinese-poetry</code>.
              Mọi trích dẫn đều truy vết tới commit, đường dẫn tệp, con trỏ bản ghi và vai trò bằng chứng rõ ràng.
            </p>
          </div>
          {manifest?.sourceCommit && (
            <div className="shrink-0 rounded-xl border border-border bg-card-soft/75 px-3.5 py-2.5 text-xs text-muted-foreground tabular-nums">
              <div>
                Snapshot:{' '}
                <code className="font-mono font-semibold text-foreground">
                  {manifest.sourceCommit.slice(0, 10)}
                </code>
              </div>
              <div className="mt-0.5">
                Parser v{manifest.parserVersion} · Chunk v{manifest.chunkingVersion}
              </div>
            </div>
          )}
        </div>

        {/* Separated Coverage Metrics & Live AI Runtime Status */}
        {statsLoading ? (
          <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Đang tải chỉ số độ bao phủ kho cổ thư...
          </div>
        ) : statsError ? (
          <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {statsError}
          </div>
        ) : manifest ? (
          <div className="mt-5 space-y-4">
            {/* Live Runtime Status Strip */}
            {runtimeStatus && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card-soft/65 p-3 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                    runtimeStatus.retrievalMode === 'hybrid_active'
                      ? 'border-emerald-700/30 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-200'
                      : 'border-amber-700/30 bg-amber-500/10 text-amber-900 dark:border-amber-400/30 dark:text-amber-200'
                  }`}
                >
                  Truy xuất:{' '}
                  {runtimeStatus.retrievalMode === 'hybrid_active'
                    ? 'Hybrid (BM25 + Dense)'
                    : 'Lexical BM25 + Exact'}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-foreground">
                  <Cloud className="size-3.5 text-primary" aria-hidden="true" />
                  Qwen AI ({runtimeStatus.generationModel.configured}):{' '}
                  <strong className={runtimeStatus.generationModel.status === 'ready' ? 'text-primary' : 'text-amber-700 dark:text-amber-300'}>
                    {runtimeStatus.generationModel.status === 'ready'
                      ? runtimeStatus.generationModel.runtime === 'cloud-ai'
                        ? 'Cloud Sẵn sàng'
                        : 'Local Sẵn sàng'
                      : 'Chưa kết nối'}
                  </strong>
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-muted-foreground">
                  Embedding ({runtimeStatus.embeddingModel.configured}):{' '}
                  <strong className="text-foreground">
                    {runtimeStatus.embeddingModel.status === 'ready' ? 'Sẵn sàng' : 'Lexical fallback'}
                  </strong>
                </span>
              </div>
            )}

            {/* 6 Granular Metrics Grid — responsive 1 -> 2 -> 3 -> 6 cols with zero overflow */}
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
              <div className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Tệp hợp lệ
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-foreground tabular-nums">
                  {manifest.eligibleContentFiles}
                  <span className="text-xs font-normal text-muted-foreground">
                    /{manifest.totalFilesScanned} quét
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  Loại trừ {manifest.excludedFiles} tệp phụ
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Tác phẩm chuẩn
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-foreground tabular-nums">
                  {(manifest.canonicalDocumentCount ?? 0).toLocaleString('vi-VN')}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  Từ {(manifest.rawRecordsParsed ?? 0).toLocaleString('vi-VN')} bản ghi thô
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Phân đoạn
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-primary tabular-nums">
                  {manifest.chunkCount.toLocaleString('vi-VN')}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  {manifest.ichingCoreCount} Chu Dịch + {manifest.classicalRefCount} Cổ thư
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Trùng / Dị bản
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-foreground tabular-nums">
                  {manifest.exactDuplicatesMerged ?? 0}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    / {manifest.editionVariantsLinked ?? 0} dị bản
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  Hợp nhất vào alias
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Chỉ mục BM25
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-primary tabular-nums">
                  {(manifest.lexicalIndexedChunks ?? manifest.chunkCount).toLocaleString('vi-VN')}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">100% bao phủ toàn văn</div>
              </div>

              <div className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Vector Dense
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-gold-soft tabular-nums">
                  {(manifest.vectorEmbeddedChunks ?? 0).toLocaleString('vi-VN')}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  Chờ: {(manifest.pendingEmbeddingChunks ?? 0).toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            {/* Dataset Filter Chips */}
            {manifest.datasets && manifest.datasets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCollection('');
                    setPage(1);
                    void runSearch({ col: '', p: 1 });
                  }}
                  className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                    collection === ''
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background/70 text-foreground hover:border-primary/50'
                  }`}
                >
                  Tất cả ({(manifest.canonicalDocumentCount ?? 0).toLocaleString('vi-VN')})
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
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                      collection === ds.dataset
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background/70 text-foreground hover:border-primary/50'
                    }`}
                  >
                    <span className="font-semibold">{ds.collection_vi}</span>{' '}
                    <span className="opacity-80 tabular-nums">
                      ({ds.canonical_documents.toLocaleString('vi-VN')})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </header>

      {/* Search Studio Bar */}
      <div className="oriental-card space-y-4 p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            void runSearch({ p: 1 });
          }}
          className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto]"
        >
          <div className="relative min-w-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm kiếm cổ thư"
              placeholder="Tìm bằng tiếng Việt, Hán Việt, Hán văn giản/phồn thể, tác giả hoặc cụm từ..."
              style={{ paddingLeft: '2.5rem' }}
              className="h-11 w-full rounded-xl border border-input bg-background pr-4 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
            <select
              aria-label="Lọc vai trò bằng chứng"
              value={evidenceRole}
              onChange={(e) => {
                setEvidenceRole(e.target.value);
                setPage(1);
                void runSearch({ role: e.target.value, p: 1 });
              }}
              className="h-11 w-full rounded-xl border border-input bg-background pl-3 pr-9 text-xs text-foreground lg:w-auto"
            >
              <option value="">Mọi vai trò nguồn</option>
              <option value="DIRECT_RULE_SOURCE">Kinh văn trực tiếp</option>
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
              className="h-11 w-full rounded-xl border border-input bg-background pl-3 pr-9 text-xs text-foreground lg:w-auto"
            >
              <option value="">Mọi tầng (Tier)</option>
              <option value="1">Tier 1 — Kinh điển</option>
              <option value="2">Tier 2 — Cổ văn &amp; Mông học</option>
            </select>

            <select
              aria-label="Chế độ truy xuất"
              value={retrievalMode}
              onChange={(e) => {
                const next = e.target.value as 'hybrid' | 'lexical_only' | 'dense_only';
                setRetrievalMode(next);
                setPage(1);
                void runSearch({ mode: next, p: 1 });
              }}
              className="h-11 w-full rounded-xl border border-input bg-background pl-3 pr-9 text-xs text-foreground lg:w-auto"
            >
              <option value="hybrid">Hybrid (RRF)</option>
              <option value="lexical_only">Lexical Only</option>
              <option value="dense_only" disabled={!manifest?.hasVectors}>
                Dense Only {manifest?.hasVectors ? '' : '(Local)'}
              </option>
            </select>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-92 disabled:opacity-60"
            >
              {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" aria-hidden="true" />}
              Tra cứu
            </button>
          </div>
        </form>

        {/* Quick sample chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 inline-flex items-center gap-1 font-medium text-muted-foreground">
            <Filter className="size-3.5" aria-hidden="true" /> Gợi ý:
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
              className="min-h-[32px] rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-card-soft"
            >
              {sq.label}
            </button>
          ))}
        </div>

        {/* Trace & Result Summary Bar */}
        {searchResp && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground tabular-nums">
            <div>
              Tìm thấy <strong className="text-foreground">{searchResp.totalMatches.toLocaleString('vi-VN')}</strong>{' '}
              tác phẩm · Trang {searchResp.page}/{Math.max(1, searchResp.totalPages)} ·{' '}
              <span className="font-mono">{searchResp.trace.latencyMs}ms</span>
            </div>
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-gold"
            >
              <Info className="size-3.5" aria-hidden="true" />
              {showTrace ? 'Ẩn Trace truy xuất' : 'Xem Trace truy xuất'}
            </button>
          </div>
        )}

        {showTrace && searchResp && (
          <div className="space-y-1 overflow-x-auto rounded-xl border border-border bg-background/80 p-3.5 font-mono text-[11px] text-muted-foreground">
            <div>
              Ngôn ngữ: <strong className="text-foreground">{searchResp.trace.detectedLanguage}</strong> | Kênh
              RRF: <strong className="text-foreground">{searchResp.trace.channelsUsed.join(' + ') || 'none'}</strong> |
              Vector active: <strong>{String(searchResp.trace.vectorSearchActive)}</strong>
            </div>
            <div>Miền định tuyến: {searchResp.trace.routedDomains.join(', ')}</div>
            <div>
              Miền loại trừ (Tarot OFF):{' '}
              <strong className="text-destructive">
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
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
          {searchError}
        </div>
      )}

      {/* Results + Document Reader Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Paginated Search Results */}
        <div className="min-w-0 space-y-3 lg:col-span-7">
          {searching && !searchResp ? (
            <div className="oriental-card p-8 text-center text-sm text-muted-foreground">
              <Loader2 className="mx-auto mb-2 size-6 animate-spin" aria-hidden="true" /> Đang truy xuất kho cổ thư...
            </div>
          ) : searchResp && searchResp.items.length === 0 ? (
            <div className="oriental-card space-y-2 p-8 text-center">
              <BookOpen className="mx-auto size-7 text-muted-foreground" aria-hidden="true" />
              <div className="font-heading font-semibold text-foreground">Không tìm thấy nguồn phù hợp</div>
              <p className="text-xs text-muted-foreground">
                Thử đổi từ khóa tiếng Việt / Hán tự hoặc bỏ bộ lọc. Lưu ý: nguồn Tarot hiện đang tắt theo cấu hình.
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
                  className={`cursor-pointer rounded-2xl border p-4 transition sm:p-5 ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-[var(--shadow-card)]'
                      : 'border-border bg-card hover:border-border-gold'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-primary">
                        {item.source_book}
                        {item.author ? ` · ${item.author}` : ''}
                        {item.dynasty ? ` (${item.dynasty})` : ''}
                      </div>
                      <h3 className="mt-0.5 mb-0 font-heading text-base font-bold text-foreground">
                        {item.title}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.label}
                    </span>
                  </div>

                  <p className="mt-2.5 mb-0 line-clamp-3 whitespace-pre-line font-cjk text-sm leading-relaxed text-foreground">
                    {item.content_zh}
                  </p>
                  {item.content_vi && (
                    <p className="mt-1.5 mb-0 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.content_vi}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
                    <span className="max-w-full truncate font-mono">
                      {item.source_path} · {item.source_record_pointer}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.matchReason && (
                        <span className="rounded-md bg-card-soft px-2 py-0.5 text-foreground/85">
                          {item.matchReason}
                        </span>
                      )}
                      {item.source_aliases && item.source_aliases.length > 0 && (
                        <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-amber-800 dark:text-amber-200">
                          +{item.source_aliases.length} bản trùng hợp nhất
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
            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs tabular-nums">
              <button
                type="button"
                disabled={page <= 1 || searching}
                onClick={() => {
                  const next = Math.max(1, page - 1);
                  setPage(next);
                  void runSearch({ p: next });
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 font-medium text-foreground disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" /> Trang trước
              </button>
              <span className="text-muted-foreground">
                Trang <strong className="text-foreground">{searchResp.page}</strong> / {searchResp.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= searchResp.totalPages || searching}
                onClick={() => {
                  const next = Math.min(searchResp.totalPages, page + 1);
                  setPage(next);
                  void runSearch({ p: next });
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 font-medium text-foreground disabled:opacity-40"
              >
                Trang sau <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Document Reader & Source Inspector */}
        <aside className="min-w-0 lg:col-span-5">
          <div className="oriental-card sticky top-24 p-5">
            {docLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Đang mở nguyên văn &amp; nguồn kiểm chứng...
              </div>
            ) : !selectedDoc ? (
              <div className="space-y-2 py-12 text-center">
                <FileText className="mx-auto size-8 text-muted-foreground opacity-60" aria-hidden="true" />
                <div className="font-heading text-base font-bold text-foreground">
                  Trình Đọc Cổ Thư &amp; Kiểm Định Nguồn
                </div>
                <p className="mx-auto max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Chọn bất kỳ tác phẩm nào ở danh sách bên trái để đọc toàn bộ nguyên văn, xem mã truy vết
                  GitHub snapshot, vai trò bằng chứng và yêu cầu Qwen AI dịch/giải nghĩa trực tuyến.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-primary">
                      {selectedDoc.document.collection_vi}
                      {selectedDoc.document.author_original ? ` · ${selectedDoc.document.author_original}` : ''}
                    </div>
                    <h2 className="mt-0.5 mb-0 font-heading text-lg font-bold text-foreground">
                      {selectedDoc.document.work_title_vi ?? selectedDoc.document.work_title_original}
                    </h2>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      Nguyên đề: <span className="font-cjk">{selectedDoc.document.work_title_original}</span>
                      {selectedDoc.document.dynasty ? ` · Triều đại: ${selectedDoc.document.dynasty}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Đóng trình đọc"
                    onClick={() => setSelectedDoc(null)}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card-soft text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* Evidence Role Notice */}
                <div
                  className={`rounded-xl border px-3 py-2.5 text-xs ${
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

                {/* Full Original Text */}
                <div className="max-h-72 overflow-y-auto rounded-xl border border-border bg-background/80 p-4">
                  <div className="mb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase tabular-nums">
                    Nguyên văn ({selectedDoc.document.paragraph_count} đoạn · {selectedDoc.chunks.length} phân đoạn chỉ mục)
                  </div>
                  <div className="whitespace-pre-line font-cjk text-sm leading-7 text-foreground">
                    {selectedDoc.document.original_text}
                  </div>
                </div>

                {selectedDoc.document.translation_vi && (
                  <div className="rounded-xl border border-border bg-background/80 p-3.5 text-xs leading-relaxed text-foreground">
                    <div className="mb-1 font-semibold text-primary">
                      Bản dịch đã hiệu đính ({selectedDoc.document.translation_status})
                    </div>
                    <div className="whitespace-pre-line">{selectedDoc.document.translation_vi}</div>
                  </div>
                )}

                {/* On-Demand Qwen AI Translate / Explain */}
                <div className="space-y-2.5 rounded-xl border border-border-gold/60 bg-card-soft/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                      Học giả Qwen AI (Dịch &amp; Giải nghĩa)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void triggerQwenExplain('translate')}
                        className="min-h-[34px] rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 disabled:opacity-50"
                      >
                        Phiên âm &amp; Dịch nghĩa
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void triggerQwenExplain('explain')}
                        className="min-h-[34px] rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-92 disabled:opacity-50"
                      >
                        Giải thích triết lý
                      </button>
                    </div>
                  </div>

                  {aiLoading && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Đang gọi Qwen AI...
                    </div>
                  )}
                  {aiError && (
                    <div className="flex items-start gap-1.5 text-xs text-destructive">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {aiError}
                    </div>
                  )}
                  {aiResult && (
                    <div className="space-y-2 border-t border-border pt-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-amber-800 dark:text-amber-200">
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold">
                          AI-generated ({aiResult.model}) · Chưa kiểm duyệt học thuật thủ công
                        </span>
                        <span>{aiResult.cached ? 'Từ bộ nhớ đệm' : 'Mới tạo'}</span>
                      </div>
                      <div className="max-h-56 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-foreground">
                        {aiResult.content}
                      </div>
                    </div>
                  )}
                </div>

                {/* Source Provenance Inspector */}
                <div className="space-y-1.5 rounded-xl border border-border bg-background/80 p-3.5 text-[11px]">
                  <div className="font-semibold text-foreground">Truy vết nguồn gốc (Provenance)</div>
                  <div className="break-all font-mono text-muted-foreground">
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
                    <div className="border-t border-border pt-1.5 text-muted-foreground">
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
                      className="inline-flex items-center gap-1 pt-1 font-semibold text-primary hover:underline"
                    >
                      Mở tệp nguồn tại GitHub snapshot <ExternalLink className="size-3" aria-hidden="true" />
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
