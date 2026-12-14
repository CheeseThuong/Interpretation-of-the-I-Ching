import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  HardDrive,
  Info,
  Laptop,
  Loader2,
  MemoryStick,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  LOCAL_QWEN_MODELS,
  WASM_CPU_MODELS,
  localAiManager,
  useLocalAi,
  type FreeAiModeId,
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

const MODE_CARDS: Array<{
  id: FreeAiModeId;
  badge: string;
  title: string;
  subtitle: string;
  idealFor: string;
  cost: string;
}> = [
  {
    id: 'offline_rag',
    badge: 'Chế độ 1 · 0 MB · Tức thì',
    title: 'Động cơ Luận giải Thông minh Offline RAG',
    subtitle:
      'Chạy thuần JavaScript + Clean Semantic RAG trên đủ 4/4 gói Cổ Thư ngay trong trình duyệt. Phản hồi tức thì, không cần GPU, không tải model, không giật lag.',
    idealFor: 'Điện thoại, Tablet, PC/Laptop không có GPU, máy RAM < 8 GB hoặc khi mất mạng (Offline).',
    cost: '100% Miễn phí · 0 API Key',
  },
  {
    id: 'wasm_cpu',
    badge: 'Chế độ 2 · CPU / WASM',
    title: 'Mô hình AI Siêu nhẹ trên Trình duyệt (Không cần GPU)',
    subtitle:
      'Chạy LLM mã nguồn mở lượng tử hóa q4 (Qwen2.5 0.5B / SmolLM2) bằng ONNX Runtime Web (WASM) ngay trên CPU, tự lưu Cache API để dùng ngoại tuyến.',
    idealFor: 'PC/Laptop không có GPU chuyên dụng (không WebGPU) nhưng có RAM ≥ 4–8 GB.',
    cost: '100% Miễn phí · Chạy CPU',
  },
  {
    id: 'webgpu_local',
    badge: 'Chế độ 3 · WebGPU Cục bộ',
    title: 'Mô hình AI WebGPU Cục bộ (Tăng tốc GPU)',
    subtitle:
      'Chạy trực tiếp Qwen2.5 1.5B / 3B / Qwen3 4B lượng tử hóa q4 bằng GPU qua WebLLM Web Worker, tốc độ cao và hoàn toàn riêng tư trên máy.',
    idealFor: 'PC/Laptop có GPU hỗ trợ WebGPU và RAM ≥ 8 GB.',
    cost: '100% Miễn phí · Tăng tốc GPU',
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
  const DeviceIcon =
    caps?.deviceType === 'mobile' ? Smartphone : caps?.deviceType === 'tablet' ? Tablet : Laptop;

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
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border-gold bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Editorial Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border bg-card/90 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-gold-soft">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                100% Miễn Phí Vĩnh Viễn · 0 API Key · 0 Lỗi HTTP 500
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {caps?.isOnline === false ? (
                  <>
                    <WifiOff className="size-3 text-cinnabar-text" aria-hidden="true" /> Ngoại tuyến (Offline Ready)
                  </>
                ) : (
                  <>
                    <Wifi className="size-3 text-gold" aria-hidden="true" /> Trực tuyến
                  </>
                )}
              </span>
            </div>
            <h2
              id="localAiCenterTitle"
              className="mt-1.5 font-heading text-lg font-bold text-foreground sm:text-xl"
            >
              Trung Tâm AI Miễn Phí & Chẩn Đoán Phần Cứng Thiết Bị
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tự động đo cấu hình máy thực tế và đề xuất chế độ tối ưu. Mọi xử lý chạy 100% phía trình duyệt người dùng — không gọi máy chủ trả phí.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Trung tâm AI"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* 1. Real Hardware Profiler Dashboard */}
          <section className="rounded-xl border border-border-gold bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-bold tracking-wider text-foreground uppercase">
                <Cpu className="size-4 text-primary" aria-hidden="true" />
                1. Chẩn Đoán Phần Cứng Thực Tế Trên Thiết Bị Này
              </h3>
              <button
                type="button"
                onClick={() => void localAiManager.refreshEnvironment()}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground hover:border-gold hover:text-foreground"
              >
                <RefreshCw className="size-3" aria-hidden="true" />
                Đo lại phần cứng
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg border border-border/80 bg-background/70 p-2.5">
                <div className="text-[10px] text-muted-foreground">Thiết bị</div>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <DeviceIcon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{caps?.deviceTypeLabel || 'Đang đo...'}</span>
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-2.5">
                <div className="text-[10px] text-muted-foreground">CPU / Nhân xử lý</div>
                <div className="mt-1 text-xs font-bold text-foreground">
                  {caps?.cpuCores ? `${caps.cpuCores} nhân logic` : 'Chưa công bố'}
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-2.5">
                <div className="text-[10px] text-muted-foreground">RAM ước tính</div>
                <div className="mt-1 flex items-center gap-1 text-xs font-bold text-foreground">
                  <MemoryStick className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
                  <span>{caps?.deviceMemoryGB ? `~${caps.deviceMemoryGB} GB` : 'Trình duyệt ẩn'}</span>
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-2.5">
                <div className="text-[10px] text-muted-foreground">GPU / WebGPU</div>
                <div className="mt-1 flex items-center gap-1 text-xs font-bold text-foreground">
                  {caps?.webgpuAvailable ? (
                    <>
                      <CheckCircle2 className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
                      <span>Có WebGPU</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="size-3.5 shrink-0 text-cinnabar-text" aria-hidden="true" />
                      <span>Không GPU</span>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-2.5">
                <div className="text-[10px] text-muted-foreground">WebGL2 · WASM SIMD</div>
                <div className="mt-1 text-xs font-bold text-foreground">
                  {caps?.webgl2Supported ? 'GL2 ✓' : 'GL2 ✕'} · {caps?.wasmSimdSupported ? 'SIMD ✓' : 'SIMD ✕'}
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-background/70 p-2.5">
                <div className="text-[10px] text-muted-foreground">Bộ nhớ & Cổ thư</div>
                <div className="mt-1 flex items-center gap-1 text-xs font-bold text-foreground">
                  <HardDrive className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {caps?.storageFreeMB != null
                      ? `${(caps.storageFreeMB / 1024).toFixed(1)} GB`
                      : 'OK'}{' '}
                    · {ragStats.installedPacks}/{ragStats.totalAvailablePacks} gói
                  </span>
                </div>
              </div>
            </div>

            {caps && (
              <div className="mt-3 rounded-lg border border-gold/45 bg-accent/55 p-3 text-xs leading-relaxed text-foreground">
                <div className="flex flex-wrap items-center gap-2 font-bold text-primary">
                  <Zap className="size-3.5" aria-hidden="true" />
                  <span>Khuyến cáo tự động cho máy này:</span>
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] text-primary-foreground">
                    {caps.recommendedMode === 'offline_rag'
                      ? 'Chế độ 1 · Offline Smart RAG'
                      : caps.recommendedMode === 'wasm_cpu'
                        ? 'Chế độ 2 · CPU/WASM Siêu nhẹ'
                        : 'Chế độ 3 · WebGPU Cục bộ'}
                  </span>
                </div>
                <p className="mt-1 mb-0 text-muted-foreground">{caps.recommendationReason}</p>
              </div>
            )}
          </section>

          {/* 2. Three 100% Free Client-Side AI Modes */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">
              2. Chọn Chế Độ AI 100% Miễn Phí (Tự Động Dự Phòng Về Chế Độ 1 Khi Thiếu GPU / Mất Mạng)
            </h3>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {MODE_CARDS.map((card) => {
                const isSelected = ai.activeMode === card.id;
                const isRecommended = caps?.recommendedMode === card.id;
                const noGpu = card.id === 'webgpu_local' && caps?.webgpuAvailable === false;

                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={noGpu}
                    onClick={() => localAiManager.setFreeAiMode(card.id)}
                    className={cn(
                      'flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all',
                      isSelected
                        ? 'border-2 border-primary bg-primary/8 shadow-sm'
                        : 'border-border bg-card hover:border-gold',
                      noGpu && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="rounded-md bg-card-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                          {card.badge}
                        </span>
                        {isRecommended && (
                          <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-[#1E120C]">
                            Khuyên dùng cho thiết bị này
                          </span>
                        )}
                      </div>
                      <div className="mt-2 font-heading text-sm font-bold text-foreground">
                        {card.title}
                      </div>
                      <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted-foreground">
                        {card.subtitle}
                      </p>
                    </div>
                    <div className="mt-3 border-t border-border/70 pt-2 text-[10px] text-muted-foreground">
                      <div>
                        <strong className="text-foreground">Phù hợp:</strong> {card.idealFor}
                      </div>
                      <div className="mt-1 font-semibold text-gold-soft">
                        {isSelected ? '✓ Đang được chọn' : card.cost}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Download / Status Progress Banner */}
          {(isBusy || ai.errorMessage || ai.loadedModelId) && (
            <div
              className={cn(
                'rounded-xl border p-3.5 text-xs',
                ai.errorMessage
                  ? 'border-cinnabar/45 bg-cinnabar-soft text-cinnabar-text'
                  : 'border-gold/50 bg-accent/55 text-foreground',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  {isBusy && <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />}
                  <span>{ai.errorMessage || ai.progressText}</span>
                </div>
                {ai.loadedModelId && (
                  <button
                    type="button"
                    onClick={() => void localAiManager.unloadModel()}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-destructive hover:text-destructive"
                  >
                    Giải phóng RAM/VRAM
                  </button>
                )}
              </div>
              {(ai.status === 'downloading' || ai.status === 'initializing') && (
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.max(5, Math.round(ai.downloadProgress * 100))}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* 3A. Mode 2 Models (CPU / WASM — No GPU Needed) */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-foreground uppercase">
              <Cpu className="size-4 text-gold" aria-hidden="true" />
              3A. Mô Hình Chế Độ 2 — CPU/WASM Miễn Phí (Cho PC Không Có GPU)
            </h3>
            <div className="space-y-2">
              {WASM_CPU_MODELS.map((m) => {
                const isLoaded = ai.loadedModelId === m.id && ai.loadedRuntime === 'wasm';
                const isCached = ai.cachedWasmModelIds.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5',
                      isLoaded ? 'border-gold bg-accent/45' : 'border-border bg-card',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{m.label}</span>
                        <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          ~{m.approxDownloadMB} MB · Không cần GPU
                        </span>
                        {isLoaded && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                            Đang chạy CPU/WASM
                          </span>
                        )}
                        {!isLoaded && isCached && (
                          <span className="rounded-full border border-gold/50 bg-accent px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                            Đã lưu Cache Offline
                          </span>
                        )}
                      </div>
                      <p className="mt-1 mb-0 text-[11px] text-muted-foreground">{m.recommendedFor}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void localAiManager.initializeWasmModelById(m.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        {isLoaded ? 'Đang hoạt động' : isCached ? 'Nạp từ Cache' : 'Tải & Kích hoạt'}
                      </button>
                      {isCached && (
                        <button
                          type="button"
                          title="Xóa cache mô hình WASM"
                          onClick={() => void localAiManager.deleteCachedModel(m.id)}
                          className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:border-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3B. Mode 3 Models (WebGPU Local — For PCs with GPU) */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-foreground uppercase">
              <Sparkles className="size-4 text-gold" aria-hidden="true" />
              3B. Mô Hình Chế Độ 3 — WebGPU Cục Bộ (Cho PC Có GPU Hỗ Trợ WebGPU)
            </h3>
            <div className="space-y-2">
              {LOCAL_QWEN_MODELS.map((m) => {
                const effId = caps?.webgpuAvailable && !caps.shaderF16Supported ? m.f32FallbackId : m.id;
                const isLoaded = (ai.loadedModelId === effId || ai.loadedModelId === m.id) && ai.loadedRuntime === 'webgpu';
                const isCached = ai.cachedModelIds.includes(effId) || ai.cachedModelIds.includes(m.id);

                return (
                  <div
                    key={m.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5',
                      isLoaded ? 'border-gold bg-accent/45' : 'border-border bg-card',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{m.label}</span>
                        <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          ~{m.approxDownloadMB} MB · ~{m.vramRequiredMB} MB VRAM
                        </span>
                        {isLoaded && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                            Đang chạy WebGPU
                          </span>
                        )}
                        {!isLoaded && isCached && (
                          <span className="rounded-full border border-gold/50 bg-accent px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                            Đã lưu Cache Offline
                          </span>
                        )}
                      </div>
                      <p className="mt-1 mb-0 text-[11px] text-muted-foreground">{m.recommendedFor}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy || caps?.webgpuAvailable === false}
                        onClick={() => {
                          localAiManager.selectModel(effId);
                          void localAiManager.initializeSelectedModel();
                        }}
                        className={cn(
                          'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                          isLoaded
                            ? 'border border-gold/50 bg-accent text-gold-soft'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90',
                          (isBusy || caps?.webgpuAvailable === false) && 'cursor-not-allowed opacity-50',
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
                            title="Xóa cache mô hình WebGPU"
                            onClick={() => setConfirmDeleteId(effId)}
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:border-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Local Knowledge Packs & Backup */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-foreground uppercase">
                <Database className="size-3.5 text-gold" aria-hidden="true" />
                Kho Cổ Thư Cục Bộ ({ragStats.installedPacks}/{ragStats.totalAvailablePacks} gói)
              </h4>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Tổng {ragStats.totalIndexedChunks.toLocaleString('vi-VN')} đoạn tri thức chuẩn hóa trong IndexedDB — phục vụ 100% Clean Semantic RAG ngay cả khi mất mạng.
              </p>
              <button
                type="button"
                onClick={() => void localRagEngine.installAllAvailablePacks().then(() => setRagStats(localRagEngine.getSummaryStats()))}
                className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-gold bg-background px-3 text-xs font-semibold text-foreground hover:bg-card-soft"
              >
                <RefreshCw className="size-3.5 text-primary" aria-hidden="true" />
                Đồng bộ đủ 4/4 gói Cổ Thư
              </button>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <h4 className="text-xs font-bold tracking-wider text-foreground uppercase">
                Sao Lưu & Khôi Phục Hồ Sơ Offline
              </h4>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Xuất/nhập tệp JSON toàn bộ hồ sơ lá số, báo cáo 12 chương và nhật ký chiêm nghiệm.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    downloadWorkspaceBackupFile();
                    setBackupNotice('Đã tải xuống tệp sao lưu JSON thành công.');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-gold bg-background px-3 text-xs font-semibold text-foreground hover:bg-card-soft"
                >
                  <Download className="size-3.5 text-primary" aria-hidden="true" />
                  Xuất JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-gold"
                >
                  <Upload className="size-3.5 text-gold" aria-hidden="true" />
                  Nhập JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleImportBackup}
                />
              </div>
              {backupNotice && <p className="mt-2 mb-0 text-[11px] font-medium text-primary">{backupNotice}</p>}
            </div>
          </section>

          <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-card/60 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="m-0">
              <strong>Bảo vệ Zero-Failure (Không bao giờ lỗi 500):</strong> Toàn bộ 3 chế độ đều 100% miễn phí phía trình duyệt, không yêu cầu API key hay máy chủ trả phí. Nếu máy không có GPU, mất mạng, thiếu RAM hoặc bạn chưa tải model, hệ thống luôn chạy Chế độ 1 (Offline Smart RAG) mượt mà và trọn vẹn.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocalAiCenter;
