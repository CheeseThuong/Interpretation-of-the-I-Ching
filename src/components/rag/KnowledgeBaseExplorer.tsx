import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Download,
  Filter,
  Info,
  Loader2,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  localRagEngine,
  type KnowledgePackStatusView,
} from '@/lib/rag-local/localRagEngine';
import { localAiManager, useLocalAi } from '@/lib/local-ai';
import { runUnifiedAiInterpretation } from '@/lib/ai/unifiedAiClient';
import { sanitizeAiDisplayMarkdown } from '@/lib/ai/outputSanitizer';
import {
  buildAiCacheKey,
  getCachedAiReading,
  saveCachedAiReading,
} from '@/lib/storage/deviceCache';
import LocalAiCenter from '@/components/local-ai/LocalAiCenter';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import type {
  ClassicalRagChunk,
  EvidenceRole,
  RagSearchResponse,
} from '../../types/rag';

const FAVORITES_STORAGE_KEY = 'chudich_favorite_passages_v5';

const SAMPLE_QUERIES = [
  { label: 'Tử Vi · Chính Tinh', query: 'Tử Vi chính tinh miếu vượng' },
  { label: 'Tứ Hóa Nam Phái', query: 'Tứ Hóa Hóa Lộc Hóa Quyền Hóa Khoa Hóa Kỵ' },
  { label: 'Vô Chính Diệu · Tuần Triệt', query: 'Vô Chính Diệu Tuần Triệt mượn xung chiếu' },
  { label: 'Chu Dịch · Thuần Càn', query: 'Chu Dịch Thuần Càn 元亨利贞' },
  { label: 'Đại Học · Tu Thân', query: 'Đại Học tu thân tề gia 明明德' },
  { label: 'Luận Ngữ · Quân Tử', query: 'Luận Ngữ quân tử 君子' },
  { label: 'Bát Tự · Nhật Chủ', query: 'Bát Tự Nhật Chủ Dụng Thần Tiết khí' },
  { label: 'Kỳ Môn · Mai Hoa', query: 'Kỳ Môn Độn Giáp Mai Hoa Thể Dụng' },
];

const EVIDENCE_ROLE_META: Record<
  EvidenceRole,
  { label: string; desc: string; badgeClass: string }
> = {
  DIRECT_RULE_SOURCE: {
    label: 'Quy Tắc & Kinh Văn Trực Tiếp',
    desc: 'Quy tắc Nam Phái (Tử Vi, Bát Tự, Mai Hoa, Kỳ Môn) và kinh văn gốc Chu Dịch.',
    badgeClass:
      'border-primary/35 bg-primary/10 text-primary dark:border-gold/40 dark:text-gold',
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
    badgeClass: 'border-border bg-card-soft text-foreground',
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

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

interface LocalExplainResult {
  chunkId: string;
  mode: 'translate' | 'explain';
  modelId: string;
  content: string;
  durationMs: number;
  aiGenerated: true;
}

const KnowledgeBaseExplorer: React.FC = () => {
  const localAi = useLocalAi();
  const [aiCenterOpen, setAiCenterOpen] = useState(false);

  const [packs, setPacks] = useState<KnowledgePackStatusView[]>([]);
  const [stats, setStats] = useState(() => localRagEngine.getSummaryStats());
  const [packBusyId, setPackBusyId] = useState<string | null>(null);
  const [packNotice, setPackNotice] = useState<string | null>(null);
  const [showPackManager, setShowPackManager] = useState(false);

  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState('');
  const [evidenceRole, setEvidenceRole] = useState<EvidenceRole | ''>('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavorites);
  const [page, setPage] = useState(1);

  const [searchResp, setSearchResp] = useState<RagSearchResponse | null>(null);
  const [searching, setSearching] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  const [selectedChunk, setSelectedChunk] = useState<ClassicalRagChunk | null>(null);
  const [chapterSiblings, setChapterSiblings] = useState<ClassicalRagChunk[]>([]);
  const [aiResult, setAiResult] = useState<LocalExplainResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const importPackRef = useRef<HTMLInputElement | null>(null);

  const refreshPackMetadata = useCallback(() => {
    setPacks(localRagEngine.getPackStatusList());
    setStats(localRagEngine.getSummaryStats());
  }, []);

  const runSearch = useCallback(
    async (opts?: {
      q?: string;
      col?: string;
      role?: EvidenceRole | '';
      p?: number;
    }) => {
      const qVal = opts?.q !== undefined ? opts.q : query;
      const colVal = opts?.col !== undefined ? opts.col : collection;
      const roleVal = opts?.role !== undefined ? opts.role : evidenceRole;
      const pageVal = opts?.p !== undefined ? opts.p : page;

      setSearching(true);
      setSearchError(null);
      try {
        const res = await localRagEngine.search({
          query: qVal,
          collection: colVal || undefined,
          evidenceRole: roleVal || undefined,
          page: pageVal,
          pageSize: 12,
        });
        setSearchResp(res);
        refreshPackMetadata();
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Lỗi tìm kiếm kho cổ thư cục bộ');
      } finally {
        setSearching(false);
      }
    },
    [query, collection, evidenceRole, page, refreshPackMetadata],
  );

  useEffect(() => {
    let active = true;
    void localRagEngine
      .ensureInitialized()
      .then(async () => {
        if (!active) return;
        refreshPackMetadata();
        const res = await localRagEngine.search({ query: '', page: 1, pageSize: 12 });
        if (active) setSearchResp(res);
      })
      .catch((err) => {
        if (active) setSearchError(err instanceof Error ? err.message : 'Không khởi tạo được kho cổ thư cục bộ');
      })
      .finally(() => {
        if (active) setSearching(false);
      });

    const unsub = localRagEngine.subscribe(refreshPackMetadata);
    return () => {
      active = false;
      unsub();
    };
  }, [refreshPackMetadata]);

  const toggleFavorite = (chunkId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(chunkId) ? prev.filter((id) => id !== chunkId) : [chunkId, ...prev];
      saveFavorites(next);
      return next;
    });
  };

  const openPassage = (chunk: ClassicalRagChunk) => {
    const ctx = localRagEngine.getChunkWithContext(chunk.id);
    const resolved = ctx.chunk ?? chunk;
    setSelectedChunk(resolved);
    setChapterSiblings(ctx.chapterSiblings);
    setAiResult(null);
    setAiError(null);
    void getCachedAiReading(
      buildAiCacheKey({ scopeId: resolved.id, module: 'library_explain', subKey: 'explain' }),
    ).then((cached) => {
      if (cached && cached.content.trim()) {
        setAiResult({
          chunkId: resolved.id,
          mode: 'explain',
          modelId: 'Chu Dịch AI',
          content: cached.content,
          durationMs: 0,
          aiGenerated: true,
        });
      }
    });
  };

  const handleSyncAllFourPacks = async () => {
    setPackBusyId('__all__');
    setPackNotice(null);
    try {
      const count = await localRagEngine.installAllAvailablePacks();
      setPackNotice(`Đã cài đặt & đồng bộ thành công ${count}/4 gói Cổ Thư vào IndexedDB (sẵn sàng chạy Offline 100%).`);
      await runSearch({ p: 1 });
    } catch (err) {
      setPackNotice(`Không thể đồng bộ gói: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setPackBusyId(null);
    }
  };

  const handleInstallPack = async (packId: string) => {
    setPackBusyId(packId);
    setPackNotice(null);
    try {
      const stored = await localRagEngine.installPack(packId);
      setPackNotice(
        `Đã cài đặt & kiểm toàn vẹn SHA-256 gói "${stored.title}" (${stored.chunks.length} phân đoạn) vào IndexedDB.`,
      );
      await runSearch({ p: 1 });
    } catch (err) {
      setPackNotice(`Lỗi cài gói: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setPackBusyId(null);
    }
  };

  const handleRemovePack = async (packId: string) => {
    setPackBusyId(packId);
    setPackNotice(null);
    try {
      await localRagEngine.removePack(packId);
      setPackNotice(`Đã gỡ gói "${packId}" khỏi bộ nhớ IndexedDB.`);
      await runSearch({ p: 1 });
    } catch (err) {
      setPackNotice(`Lỗi gỡ gói: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setPackBusyId(null);
    }
  };

  const handleExportPacks = async () => {
    try {
      const bundleJson = await localRagEngine.exportInstalledPacksBundle();
      const blob = new Blob([bundleJson], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chudich-knowledge-packs-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setPackNotice('Đã xuất toàn bộ gói cổ thư đã cài thành tệp JSON offline.');
    } catch (err) {
      setPackNotice(`Không thể xuất gói: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleImportPackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const stored = await localRagEngine.importPackFromJson(text);
      setPackNotice(`Đã nhập thành công gói "${stored.title}" (${stored.chunks.length} phân đoạn) vào IndexedDB.`);
      await runSearch({ p: 1 });
    } catch (err) {
      setPackNotice(`Lỗi nhập tệp JSON: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      e.target.value = '';
    }
  };

  /**
   * Live AI Translate / Explain (Cloud Qwen on Vercel / dev primary → Local WebGPU fallback),
   * cached into IndexedDB for instant offline recall.
   */
  const triggerLocalQwenExplain = async (mode: 'translate' | 'explain') => {
    if (!selectedChunk) return;
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    const startedAt = performance.now();

    try {
      const excerpt = (selectedChunk.content_zh || selectedChunk.content_vi || '').slice(0, 1400);
      const passageContext = [
        `Bộ sách: ${selectedChunk.source_book} · ${selectedChunk.chapter}`,
        `Tiêu đề: ${selectedChunk.title}`,
        selectedChunk.author ? `Tác giả: ${selectedChunk.author}` : '',
        `Nguyên văn:\n${excerpt}`,
        selectedChunk.content_vi ? `Bản diễn giải sẵn có:\n${selectedChunk.content_vi.slice(0, 800)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const question =
        mode === 'translate'
          ? 'Hãy phiên âm Hán Việt chuẩn xác, dịch nghĩa mượt mà sang tiếng Việt hiện đại và giải thích các từ cổ khó hiểu trong đoạn trích trên.'
          : 'Hãy giải thích ngọn ngành ý nghĩa triết lý, bối cảnh lịch sử và cách ứng dụng tinh thần đoạn trích trên vào đời sống hôm nay.';

      const result = await runUnifiedAiInterpretation({
        mode: 'expert_chat',
        scopeId: selectedChunk.id,
        subKey: `library_${mode}`,
        title: `${mode === 'translate' ? 'Dịch Hán Việt' : 'Giải nghĩa'}: ${selectedChunk.title}`,
        contextMarkdown: passageContext,
        userRequest: question,
        maxTokens: 2400,
      });

      const cleanContent = sanitizeAiDisplayMarkdown(result.content);
      const durationMs = Math.round(performance.now() - startedAt);
      setAiResult({
        chunkId: selectedChunk.id,
        mode,
        modelId: 'Chu Dịch AI',
        content: cleanContent,
        durationMs,
        aiGenerated: true,
      });
      await saveCachedAiReading({
        cacheKey: buildAiCacheKey({
          scopeId: selectedChunk.id,
          module: 'library_explain',
          subKey: mode,
        }),
        module: 'library_explain',
        subKey: mode,
        title: `${selectedChunk.title} (${mode})`,
        content: cleanContent,
      });
    } catch (err) {
      const st = localAiManager.getState();
      if (st.activeProfile !== 'rule_only' && st.status === 'ready') {
        try {
          const excerpt = (selectedChunk.content_zh || selectedChunk.content_vi || '').slice(0, 1100);
          const res = await localAiManager.streamGenerate({
            systemPrompt:
              'Bạn là học giả Hán Nôm và triết học phương Đông. Giải thích rõ ràng, mạch lạc bằng tiếng Việt, không kèm mã kỹ thuật.',
            userPrompt: `${mode === 'translate' ? 'Phiên âm Hán Việt và dịch nghĩa' : 'Giải nghĩa chuyên sâu'} đoạn sau (${selectedChunk.source_book} · ${selectedChunk.title}):\n${excerpt}`,
            temperature: 0.3,
            maxTokens: 1200,
          });
          const clean = sanitizeAiDisplayMarkdown(res.content);
          setAiResult({
            chunkId: selectedChunk.id,
            mode,
            modelId: res.modelId,
            content: clean,
            durationMs: res.totalDurationMs,
            aiGenerated: true,
          });
          return;
        } catch {
          // fall through to error
        }
      }
      setAiError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối AI dịch/giải nghĩa cổ thư. Vui lòng bấm thử lại.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const displayedItems = searchResp
    ? favoritesOnly
      ? searchResp.items.filter((it) => favoriteIds.includes(it.id))
      : searchResp.items
    : [];

  return (
    <>
      <section className="mx-auto w-[min(var(--container),calc(100%-24px))] max-w-full space-y-6 py-7 sm:w-[min(var(--container),calc(100%-32px))] sm:py-9">
        {/* Header & Offline Metrics */}
        <header className="oriental-card p-5 sm:p-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Database className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Kho Cổ Thư Offline · {stats.installedPacks}/{stats.totalAvailablePacks || 4} Gói Sẵn Sàng · Clean Semantic RAG
                </span>
              </div>
              <h1 className="m-0 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Thư Viện Cổ Thư &amp; Gói Tri Thức Cục Bộ
              </h1>
              <p className="m-0 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Tra cứu xuyên ngôn ngữ Việt – Hán Việt – Hán văn giản/phồn thể hoàn toàn trên trình duyệt qua
                Okapi BM25 &amp; IndexedDB, gồm quy tắc Tử Vi Nam Phái, Chu Dịch 64 quẻ, Tứ Thư, Luận Ngữ và tuyển tập cổ văn.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                disabled={packBusyId === '__all__'}
                onClick={() => void handleSyncAllFourPacks()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-92 disabled:opacity-50"
              >
                {packBusyId === '__all__' ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="size-4" aria-hidden="true" />
                )}
                {stats.installedPacks >= (stats.totalAvailablePacks || 4)
                  ? `${stats.installedPacks}/${stats.totalAvailablePacks || 4} Gói Sẵn Sàng`
                  : `Tải đủ ${stats.totalAvailablePacks || 4}/4 Gói Offline`}
              </button>
              <button
                type="button"
                onClick={() => setShowPackManager((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-gold bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-card-soft"
              >
                <Package className="size-4 text-gold" aria-hidden="true" />
                {showPackManager ? 'Ẩn Quản Lý Gói' : `Quản Lý Gói (${stats.installedPacks}/${stats.totalAvailablePacks})`}
              </button>
              <button
                type="button"
                onClick={() => setAiCenterOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:border-gold"
              >
                <Cpu className="size-4 text-primary" aria-hidden="true" />
                {localAi.loadedModelId ? `AI Cục Bộ: ${localAi.loadedModelId}` : 'Trung Tâm AI Miễn Phí'}
              </button>
            </div>
          </div>

          {/* Honest Local Coverage Bar */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Gói đã cài Offline
              </div>
              <div className="mt-1 font-heading text-xl font-bold text-primary tabular-nums">
                {stats.installedPacks} / {stats.totalAvailablePacks}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">Lưu trong IndexedDB</div>
            </div>
            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Phân đoạn đã lập chỉ mục
              </div>
              <div className="mt-1 font-heading text-xl font-bold text-foreground tabular-nums">
                {stats.totalIndexedChunks.toLocaleString('vi-VN')}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Tổng kho tĩnh: {stats.totalManifestChunks.toLocaleString('vi-VN')} đoạn
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Chế độ truy xuất
              </div>
              <div className="mt-1 text-sm font-bold text-foreground">Lexical-only Local</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                BM25 + Exact + Việt–Hán (0 API)
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Đầu sách &amp; Đoạn đã lưu
              </div>
              <div className="mt-1 font-heading text-xl font-bold text-gold-soft tabular-nums">
                {stats.uniqueBooks}{' '}
                <span className="text-xs font-normal text-muted-foreground">
                  / {favoriteIds.length} yêu thích
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">Tarot OFF · 0% rò rỉ</div>
            </div>
          </div>

          {/* Knowledge Pack Manager Drawer (Section 20 & 30) */}
          {showPackManager && (
            <div className="mt-5 space-y-3 rounded-xl border border-border-gold bg-card-soft/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="m-0 text-sm font-bold text-foreground">
                    Quản Lý Gói Tri Thức Cổ Thư (Checksum SHA-256 · IndexedDB)
                  </h2>
                  <p className="m-0 text-xs text-muted-foreground">
                    Tải gói tĩnh một lần về trình duyệt, tự động kiểm toàn vẹn SHA-256 và tra cứu 100% khi mất mạng.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleExportPacks()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-gold"
                  >
                    <Download className="size-3.5 text-primary" />
                    Xuất JSON Offline
                  </button>
                  <button
                    type="button"
                    onClick={() => importPackRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-gold"
                  >
                    <Upload className="size-3.5 text-gold" />
                    Nhập Gói JSON
                  </button>
                  <input
                    ref={importPackRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleImportPackFile}
                  />
                </div>
              </div>

              {packNotice && (
                <div className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-foreground">
                  {packNotice}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {packs.map((p) => (
                  <div
                    key={p.packId}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-border bg-card p-3.5 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-sm text-foreground">{p.title}</strong>
                        {p.installed ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-accent px-2 py-0.5 text-[10px] font-bold text-gold-soft">
                            <ShieldCheck className="size-3" /> Đã cài · Xác thực OK
                          </span>
                        ) : (
                          <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
                            Chưa cài ({p.sizeKB} KB)
                          </span>
                        )}
                      </div>
                      <p className="mt-1 mb-0 text-[11px] text-muted-foreground">{p.subtitle}</p>
                      <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[10px] text-muted-foreground">
                        <span>{p.chunkCount.toLocaleString('vi-VN')} đoạn</span>
                        <span>· {p.sizeKB} KB</span>
                        <span>· {p.evidenceRoleSummary}</span>
                        <span>· sha256:{p.sha256.slice(0, 10)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      {!p.installed ? (
                        <button
                          type="button"
                          disabled={packBusyId === p.packId}
                          onClick={() => void handleInstallPack(p.packId)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                        >
                          {packBusyId === p.packId ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Download className="size-3.5" />
                          )}
                          Tải &amp; Cài Offline
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={packBusyId === p.packId}
                          onClick={() => void handleRemovePack(p.packId)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs text-muted-foreground hover:border-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                          Gỡ gói
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Collection Filter Chips */}
          {searchResp && searchResp.facets.collections.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCollection('');
                  setFavoritesOnly(false);
                  setPage(1);
                  void runSearch({ col: '', p: 1 });
                }}
                className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                  collection === '' && !favoritesOnly
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background/70 text-foreground hover:border-primary/50'
                }`}
              >
                Tất cả ({stats.totalIndexedChunks.toLocaleString('vi-VN')})
              </button>
              <button
                type="button"
                onClick={() => setFavoritesOnly((v) => !v)}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                  favoritesOnly
                    ? 'border-gold bg-accent text-foreground'
                    : 'border-border bg-background/70 text-foreground hover:border-gold'
                }`}
              >
                <Bookmark className="size-3.5 text-gold" />
                Đã lưu ({favoriteIds.length})
              </button>
              {searchResp.facets.collections.slice(0, 8).map((col) => (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => {
                    setCollection(col.key);
                    setFavoritesOnly(false);
                    setPage(1);
                    void runSearch({ col: col.key, p: 1 });
                  }}
                  className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs transition ${
                    collection === col.key
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background/70 text-foreground hover:border-primary/50'
                  }`}
                >
                  <span className="font-semibold">{col.label}</span>{' '}
                  <span className="opacity-80 tabular-nums">({col.count})</span>
                </button>
              ))}
            </div>
          )}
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
            <div className="relative h-11 min-w-0 self-start">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Tìm kiếm cổ thư cục bộ"
                placeholder="Tìm sao Tử Vi, Tứ Hóa, Chu Dịch, Luận Ngữ bằng tiếng Việt, Hán Việt hoặc Hán văn..."
                style={{ paddingLeft: '2.5rem' }}
                className="h-11 w-full rounded-xl border border-input bg-background pr-4 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Lọc vai trò bằng chứng"
                value={evidenceRole}
                onChange={(e) => {
                  const next = e.target.value as EvidenceRole | '';
                  setEvidenceRole(next);
                  setPage(1);
                  void runSearch({ role: next, p: 1 });
                }}
                className="h-11 rounded-xl border border-input bg-background pl-3 pr-8 text-xs text-foreground"
              >
                <option value="">Mọi vai trò nguồn</option>
                <option value="DIRECT_RULE_SOURCE">Quy tắc &amp; Kinh văn trực tiếp</option>
                <option value="DOCTRINAL_SOURCE">Triết lý &amp; Đạo lý</option>
                <option value="CULTURAL_CONTEXT">Bối cảnh văn hóa</option>
                <option value="ILLUSTRATIVE_REFERENCE">Thi ca minh họa</option>
              </select>

              <button
                type="submit"
                disabled={searching}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-92 disabled:opacity-60"
              >
                {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                Tra cứu Offline
              </button>
            </div>
          </form>

          {/* Sample Queries */}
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

          {searchResp && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground tabular-nums">
              <div>
                Tìm thấy <strong className="text-foreground">{searchResp.totalMatches.toLocaleString('vi-VN')}</strong>{' '}
                phân đoạn · Trang {searchResp.page}/{Math.max(1, searchResp.totalPages)} ·{' '}
                <span className="font-mono">{searchResp.trace.latencyMs}ms (Local IndexedDB)</span>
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
                Ngôn ngữ: <strong className="text-foreground">{searchResp.trace.detectedLanguage}</strong> | Kênh:{' '}
                <strong className="text-foreground">{searchResp.trace.channelsUsed.join(' + ')}</strong> | Vector
                active: <strong>false (Lexical-only Local Mode)</strong>
              </div>
              <div>Miền định tuyến: {searchResp.trace.routedDomains.join(', ')}</div>
              <div>
                Miền loại trừ (Tarot OFF):{' '}
                <strong className="text-destructive">{searchResp.trace.excludedDomains.join(', ') || 'none'}</strong>
              </div>
              {searchResp.trace.expandedTerms.length > 0 && (
                <div>Mở rộng Việt→Hán: {searchResp.trace.expandedTerms.join(' · ')}</div>
              )}
            </div>
          )}
        </div>

        {searchError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
            {searchError}
          </div>
        )}

        {/* Split Workspace: Search Results + Passage Reader */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-3 lg:col-span-7">
            {searching && !searchResp ? (
              <div className="oriental-card p-8 text-center text-sm text-muted-foreground">
                <Loader2 className="mx-auto mb-2 size-6 animate-spin" /> Đang lập chỉ mục kho cổ thư trong trình duyệt...
              </div>
            ) : displayedItems.length === 0 ? (
              <div className="oriental-card space-y-2 p-8 text-center">
                <BookOpen className="mx-auto size-7 text-muted-foreground" />
                <div className="text-sm font-semibold text-foreground">Không tìm thấy phân đoạn phù hợp</div>
                <p className="m-0 text-xs text-muted-foreground">
                  Thử đổi từ khóa, bỏ bộ lọc, hoặc mở <strong>Quản Lý Gói Tri Thức</strong> để cài thêm gói Cổ Văn &amp; Thi Tuyển (2.199 đoạn).
                </p>
              </div>
            ) : (
              <>
                {displayedItems.map((item) => {
                  const roleInfo =
                    EVIDENCE_ROLE_META[item.evidence_role ?? 'CULTURAL_CONTEXT'] ??
                    EVIDENCE_ROLE_META.CULTURAL_CONTEXT;
                  const isFav = favoriteIds.includes(item.id);
                  const isSelected = selectedChunk?.id === item.id;
                  return (
                    <article
                      key={item.id}
                      className={`oriental-card cursor-pointer space-y-2 p-4 transition hover:border-gold ${
                        isSelected ? 'border-2 border-primary' : ''
                      }`}
                      onClick={() => openPassage(item)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleInfo.badgeClass}`}>
                              {roleInfo.label}
                            </span>
                          </div>
                          <h3 className="mt-1 mb-0 font-heading text-base font-bold text-foreground">
                            {item.title}
                          </h3>
                          <div className="text-xs text-gold-soft">
                            {item.source_book} · {item.chapter}
                            {item.author ? ` · ${item.author}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={isFav ? 'Bỏ lưu đoạn này' : 'Lưu đoạn này'}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item.id);
                          }}
                          className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                            isFav
                              ? 'border-gold bg-accent text-gold-soft'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <Bookmark className="size-3.5" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <p className="m-0 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                        {item.content_vi || item.content_zh}
                      </p>
                    </article>
                  );
                })}

                {searchResp && searchResp.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2 text-xs">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => {
                        const next = Math.max(1, page - 1);
                        setPage(next);
                        void runSearch({ p: next });
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-3 font-semibold text-foreground disabled:opacity-45"
                    >
                      <ChevronLeft className="size-4" /> Trang trước
                    </button>
                    <span className="text-muted-foreground tabular-nums">
                      Trang {searchResp.page} / {searchResp.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= searchResp.totalPages}
                      onClick={() => {
                        const next = Math.min(searchResp.totalPages, page + 1);
                        setPage(next);
                        void runSearch({ p: next });
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-3 font-semibold text-foreground disabled:opacity-45"
                    >
                      Trang sau <ChevronRight className="size-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Passage Reader & Local Qwen Translate/Explain */}
          <aside className="min-w-0 lg:col-span-5">
            <div className="oriental-card sticky top-24 space-y-4 p-5">
              {!selectedChunk ? (
                <div className="space-y-2 py-8 text-center text-xs text-muted-foreground">
                  <BookOpen className="mx-auto size-8 text-gold/70" />
                  <div className="text-sm font-semibold text-foreground">Khung Đọc Cổ Thư &amp; Dịch Cục Bộ</div>
                  <p className="m-0">
                    Bấm chọn bất kỳ trích đoạn nào bên trái để đọc nguyên văn Hán tự, bản giải thích tiếng Việt, truy vết nguồn gốc và dịch/giải nghĩa bằng Local Qwen.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-primary">
                        {EVIDENCE_ROLE_META[selectedChunk.evidence_role ?? 'CULTURAL_CONTEXT']?.label ?? 'Tư liệu cổ thư'}
                      </div>
                      <h2 className="mt-0.5 mb-0 font-heading text-lg font-bold text-foreground">
                        {selectedChunk.title}
                      </h2>
                      <div className="text-xs text-gold-soft">
                        {selectedChunk.source_book} · {selectedChunk.chapter}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedChunk(null)}
                      aria-label="Đóng khung đọc"
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-card-soft hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {selectedChunk.content_zh && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Nguyên văn gốc (Bảo toàn)
                      </div>
                      <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 font-serif text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                        {selectedChunk.content_zh}
                      </div>
                    </div>
                  )}

                  {selectedChunk.content_vi && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Nội dung tiếng Việt đã kiểm định
                      </div>
                      <div className="rounded-xl border border-border bg-background/70 p-3.5 text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                        {selectedChunk.content_vi}
                      </div>
                    </div>
                  )}

                  {/* AI Translate / Explain Actions */}
                  <div className="space-y-2.5 border-t border-border pt-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void triggerLocalQwenExplain('translate')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                      >
                        {aiLoading ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                        Dịch Hán Việt bằng AI
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void triggerLocalQwenExplain('explain')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-gold bg-card px-3 text-xs font-semibold text-foreground hover:bg-card-soft disabled:opacity-50"
                      >
                        Giải nghĩa chuyên sâu
                      </button>
                    </div>

                    {aiError && (
                      <div className="space-y-2 rounded-xl border border-cinnabar/40 bg-cinnabar-soft p-3 text-xs text-cinnabar-text">
                        <p className="m-0">{aiError}</p>
                        <button
                          type="button"
                          onClick={() => void triggerLocalQwenExplain('explain')}
                          className="font-semibold text-primary underline underline-offset-4"
                        >
                          Thử lại →
                        </button>
                      </div>
                    )}

                    {aiResult && (
                      <div className="space-y-2 rounded-xl border border-gold/45 bg-accent/40 p-3.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border pb-1.5 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-gold-soft">
                            <CheckCircle2 className="size-3.5" />
                            {aiResult.mode === 'translate' ? 'Bản dịch Hán Việt & Giải nghĩa' : 'Phân tích chuyên sâu'}
                          </span>
                          {aiResult.durationMs > 0 && (
                            <span className="font-mono text-muted-foreground">
                              {(aiResult.durationMs / 1000).toFixed(1)}s
                            </span>
                          )}
                        </div>
                        <MarkdownRenderer content={aiResult.content} />
                      </div>
                    )}
                  </div>

                  {chapterSiblings.length > 1 && (
                    <div className="space-y-1.5 border-t border-border pt-3">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Các đoạn cùng thiên/chương ({chapterSiblings.length})
                      </div>
                      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                        {chapterSiblings.map((sib) => (
                          <button
                            key={sib.id}
                            type="button"
                            onClick={() => openPassage(sib)}
                            className={`rounded-md border px-2 py-1 text-[11px] ${
                              sib.id === selectedChunk.id
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {sib.title.slice(0, 32)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      </section>

      {aiCenterOpen && (
        <LocalAiCenter open={aiCenterOpen} onClose={() => setAiCenterOpen(false)} />
      )}
    </>
  );
};

export default KnowledgeBaseExplorer;
