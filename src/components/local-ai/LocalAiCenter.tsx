import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Database,
  Download,
  HardDrive,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  LOCAL_QWEN_MODELS,
  localAiManager,
  useLocalAi,
  type AdaptiveDeviceProfileId,
} from '@/lib/local-ai';
import { localRagEngine } from '@/lib/rag-local/localRagEngine';
import {
  downloadWorkspaceBackupFile,
  importWorkspaceBackupJson,
} from '@/lib/memory/offlineBackup';
import { cn } from '@/lib/utils';

interface LocalAiCenterProps {
  open: boolean;
  onClose: () => void;
}

const PROFILE_META: Array<{
  id: AdaptiveDeviceProfileId;
  label: string;
  badge: string;
  desc: string;
}> = [
  {
    id: 'light',
    label: 'Chế độ Nhẹ (Light)',
    badge: 'Qwen3 1.7B / 0.6B',
    desc: 'Khởi tạo nhanh, tiết kiệm VRAM (~1.5–2 GB), phù hợp laptop GPU tích hợp.',
  },
  {
    id: 'balanced',
    label: 'Cân bằng (Mặc định)',
    badge: 'Qwen3 4B MLC',
    desc: 'Khuyên dùng: tiếng Việt mạch lạc, luận cung & dịch cổ thư chính xác (~3.4 GB VRAM).',
  },
  {
    id: 'advanced',
    label: 'Chuyên sâu (Advanced)',
    badge: 'Qwen3 8B MLC',
    desc: 'Dành cho GPU rời ≥ 6–8 GB VRAM: tổng hợp đa chương và hội luận chuyên sâu.',
  },
  {
    id: 'rule_only',
    label: 'Thuật toán thuần túy',
    badge: 'Rule-only · 0 VRAM',
    desc: 'Không tải LLM; sử dụng 100% Rule Engine 108 sao, 14 mục A–N & Cổ thư IndexedDB.',
  },
];

const LocalAiCenter: React.FC<LocalAiCenterProps> = ({ open, onClose }) => {
  const ai = useLocalAi();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [ragStats, setRagStats] = useState(() => localRagEngine.getSummaryStats());
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    void localAiManager.refreshEnvironment();
    void localRagEngine.ensureInitialized().then(() => {
      setRagStats(localRagEngine.getSummaryStats());
    });
    const unsub = localRagEngine.subscribe(() => {
      setRagStats(localRagEngine.getSummaryStats());
    });
    return unsub;
  }, [open]);

  if (!open) return null;

  const caps = ai.capabilities;
  const isBusy = ai.status === 'downloading' || ai.status === 'initializing' || ai.status === 'generating';

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = importWorkspaceBackupJson(text);
      setBackupNotice(
        `Đã khôi phục ${summary.restoredKeys} mục dữ liệu cục bộ (từ bản sao lưu ${summary.exportedAt.slice(0, 10)}). Tải lại trang để đồng bộ toàn bộ hồ sơ.`,
      );
    } catch (err) {
      setBackupNotice(
        `Không thể nhập tệp sao lưu: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="localAiCenterTitle"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border-gold bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Editorial Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border bg-card/80 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-gold-soft">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Zero Remote API · Chạy trên thiết bị
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {caps?.isOnline === false ? (
                  <>
                    <WifiOff className="size-3 text-amber-600" aria-hidden="true" /> Ngoại tuyến (Offline Ready)
                  </>
                ) : (
                  <>
                    <Wifi className="size-3 text-gold" aria-hidden="true" /> Trực tuyến (sẵn sàng tải gói tĩnh)
                  </>
                )}
              </span>
            </div>
            <h2
              id="localAiCenterTitle"
              className="mt-1.5 font-heading text-lg font-bold text-foreground sm:text-xl"
            >
              Trung Tâm Local Qwen AI & Tri Thức Cục Bộ
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Suy luận trực tiếp trong trình duyệt qua WebGPU + Web Worker · Không cần API Key, không cần cài Ollama server, không gửi lá số ra máy chủ ngoài.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Trung tâm Local AI"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* 1. Hardware & WebGPU Capability Panel */}
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-bold tracking-wider text-foreground uppercase">
                <Cpu className="size-4 text-primary" aria-hidden="true" />
                1. Kiểm Định Phần Cứng & WebGPU Trình Duyệt
              </h3>
              <button
                type="button"
                onClick={() => void localAiManager.refreshEnvironment()}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:border-gold hover:text-foreground"
              >
                <RefreshCw className="size-3" aria-hidden="true" />
                Kiểm tra lại
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-lg border border-border/80 bg-background/70 p-3">
                <div className="text-[11px] text-muted-foreground">Trạng thái WebGPU</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {caps?.webgpuAvailable ? (
                    <>
                      <CheckCircle2 className="size-4 text-gold" aria-hidden="true" />
                      <span>Khả dụng ({caps.shaderF16Supported ? 'FP16' : 'FP32 fallback'})</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
                      <span>Chưa bật · Rule-only</span>
                    </>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {caps?.adapterDescription || 'Đang kiểm tra GPU Adapter...'}
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-3">
                <div className="text-[11px] text-muted-foreground">Bộ nhớ lưu trữ trình duyệt</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <HardDrive className="size-4 text-primary" aria-hidden="true" />
                  <span>
                    {caps?.storageFreeMB != null
                      ? `Trống ~${(caps.storageFreeMB / 1024).toFixed(1)} GB`
                      : 'Chưa xác định'}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  {caps?.storageUsedMB != null && caps?.storageQuotaMB != null
                    ? `Đã dùng ${caps.storageUsedMB} MB / ${Math.round(caps.storageQuotaMB / 1024)} GB`
                    : 'Cache Storage + IndexedDB'}
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-3">
                <div className="text-[11px] text-muted-foreground">Kho Cổ Thư Cục Bộ (IndexedDB)</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Database className="size-4 text-gold" aria-hidden="true" />
                  <span>
                    {ragStats.totalIndexedChunks.toLocaleString('vi-VN')} đoạn ({ragStats.installedPacks}/{ragStats.totalAvailablePacks} gói)
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  Lexical-only Local BM25 · 0 HTTP API
                </div>
              </div>
            </div>

            {caps && !caps.webgpuAvailable && caps.unsupportedReason && (
              <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                <strong>Thông báo thiết bị:</strong> {caps.unsupportedReason}
              </div>
            )}
          </section>

          {/* 2. Adaptive Device Profiles */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">
              2. Hồ Sơ Hiệu Năng Thích Ứng (Adaptive Profile)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PROFILE_META.map((prof) => {
                const selected = ai.activeProfile === prof.id;
                const disabled = prof.id !== 'rule_only' && caps?.webgpuAvailable === false;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => localAiManager.setAdaptiveProfile(prof.id)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-all',
                      selected
                        ? 'border-gold bg-card shadow-sm ring-1 ring-gold/40'
                        : 'border-border bg-card/50 hover:border-gold/60',
                      disabled && 'cursor-not-allowed opacity-55',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">{prof.label}</span>
                      <span className="rounded-md bg-background px-2 py-0.5 text-[10px] font-semibold text-primary">
                        {prof.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{prof.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Model Catalog & Cache Manager */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-foreground uppercase">
                <Sparkles className="size-4 text-gold" aria-hidden="true" />
                3. Mô Hình Qwen3 MLC Chạy Cục Bộ (Apache-2.0 · WASM v0_2_87)
              </h3>
              {ai.loadedModelId && (
                <button
                  type="button"
                  onClick={() => void localAiManager.unloadModel()}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-destructive hover:text-destructive"
                >
                  Giải phóng VRAM (Unload)
                </button>
              )}
            </div>

            {/* Live Progress / Error Banner */}
            {(isBusy || ai.errorMessage || ai.loadedModelId) && (
              <div
                className={cn(
                  'rounded-xl border p-3.5 text-xs',
                  ai.errorMessage
                    ? 'border-destructive/40 bg-destructive/10 text-destructive'
                    : ai.status === 'ready'
                      ? 'border-gold/45 bg-accent text-foreground'
                      : 'border-border-gold bg-card text-foreground',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    {isBusy && <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />}
                    <span>{ai.errorMessage || ai.progressText}</span>
                  </div>
                  {ai.status === 'generating' && (
                    <button
                      type="button"
                      onClick={() => localAiManager.cancelGeneration()}
                      className="rounded-md border border-destructive/50 px-2 py-0.5 text-[11px] font-semibold text-destructive"
                    >
                      Dừng sinh
                    </button>
                  )}
                </div>
                {(ai.status === 'downloading' || ai.status === 'initializing') && (
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${Math.max(4, Math.round(ai.downloadProgress * 100))}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              {LOCAL_QWEN_MODELS.map((m) => {
                const effId = caps?.webgpuAvailable && !caps.shaderF16Supported ? m.f32FallbackId : m.id;
                const isSelected = ai.selectedModelId === effId || ai.selectedModelId === m.id;
                const isLoaded = ai.loadedModelId === effId || ai.loadedModelId === m.id;
                const isCached = ai.cachedModelIds.includes(effId) || ai.cachedModelIds.includes(m.id);

                return (
                  <div
                    key={m.id}
                    className={cn(
                      'rounded-xl border p-3.5 transition-colors',
                      isLoaded
                        ? 'border-gold bg-accent/45'
                        : isSelected
                          ? 'border-gold bg-card'
                          : 'border-border bg-card/50',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{m.label}</span>
                          <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                            ~{m.approxDownloadMB} MB tải · {m.vramRequiredMB} MB VRAM · ctx {m.contextWindow}
                          </span>
                          {isLoaded && (
                            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                              Đang chạy trên GPU
                            </span>
                          )}
                          {!isLoaded && isCached && (
                            <span className="rounded-full border border-gold/50 bg-accent px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                              Đã lưu cache Offline
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">{m.recommendedFor}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || caps?.webgpuAvailable === false || ai.activeProfile === 'rule_only'}
                          onClick={() => {
                            localAiManager.selectModel(effId);
                            void localAiManager.initializeSelectedModel();
                          }}
                          className={cn(
                            'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                            isLoaded
                              ? 'border border-gold/50 bg-accent text-gold-soft'
                              : 'bg-primary text-primary-foreground hover:bg-primary/90',
                            (isBusy || caps?.webgpuAvailable === false || ai.activeProfile === 'rule_only') &&
                              'cursor-not-allowed opacity-50',
                          )}
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          {isLoaded ? 'Đang hoạt động' : isCached ? 'Khởi tạo từ Cache' : 'Tải & Khởi tạo'}
                        </button>

                        {isCached && (
                          confirmDeleteId === effId ? (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                void localAiManager.deleteCachedModel(effId);
                              }}
                              className="inline-flex h-9 items-center gap-1 rounded-lg bg-destructive px-2.5 text-[11px] font-semibold text-white"
                            >
                              Xác nhận xóa
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Xóa trọng số mô hình khỏi bộ nhớ cache trình duyệt"
                              onClick={() => setConfirmDeleteId(effId)}
                              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:border-destructive hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Measured Local Telemetry + Workspace JSON Backup */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-3.5">
              <h4 className="text-xs font-bold tracking-wider text-foreground uppercase">
                Đo Đạc Hiệu Năng Thực Tế
              </h4>
              <dl className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Thời gian khởi tạo</dt>
                  <dd className="font-mono font-semibold text-foreground">
                    {ai.telemetry.lastInitDurationMs != null
                      ? `${(ai.telemetry.lastInitDurationMs / 1000).toFixed(2)}s`
                      : 'Chưa đo'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">TTFT (Token đầu)</dt>
                  <dd className="font-mono font-semibold text-foreground">
                    {ai.telemetry.lastTtftMs != null ? `${ai.telemetry.lastTtftMs} ms` : 'Chưa đo'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Tốc độ sinh</dt>
                  <dd className="font-mono font-semibold text-foreground">
                    {ai.telemetry.lastTokensPerSec != null
                      ? `${ai.telemetry.lastTokensPerSec} tok/s`
                      : 'Chưa đo'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Phiên hoàn tất / lỗi</dt>
                  <dd className="font-mono font-semibold text-foreground">
                    {ai.telemetry.completedGenerations} / {ai.telemetry.failedGenerations}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <h4 className="text-xs font-bold tracking-wider text-foreground uppercase">
                Sao Lưu & Khôi Phục Dữ Liệu Offline
              </h4>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Xuất/nhập tệp JSON gồm hồ sơ mệnh chủ, lá số, báo cáo đã lưu và nhật ký chiêm nghiệm (không phụ thuộc đám mây).
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    downloadWorkspaceBackupFile();
                    setBackupNotice('Đã tải xuống tệp sao lưu JSON toàn bộ không gian làm việc.');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-gold bg-background px-3 text-xs font-semibold text-foreground hover:bg-card-soft"
                >
                  <Download className="size-3.5 text-primary" aria-hidden="true" />
                  Xuất Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-gold"
                >
                  <Upload className="size-3.5 text-gold" aria-hidden="true" />
                  Nhập Backup JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleImportBackup}
                />
              </div>
              {backupNotice && (
                <p className="mt-2 text-[11px] font-medium text-primary">{backupNotice}</p>
              )}
            </div>
          </section>

          {/* Privacy & Architecture Note */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-card/60 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p>
              <strong>Cam kết Zero Remote API:</strong> Khi tải lần đầu, trình duyệt chỉ tải các tệp trọng số tĩnh đã khóa phiên bản và lưu vào bộ nhớ cục bộ. Sau khi cài xong, toàn bộ việc lập lá số 108 sao, truy xuất cổ thư IndexedDB và luận giải Qwen chạy hoàn toàn ngoại tuyến mà không gửi dữ liệu sinh của bạn ra bất kỳ máy chủ bên ngoài nào.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocalAiCenter;

