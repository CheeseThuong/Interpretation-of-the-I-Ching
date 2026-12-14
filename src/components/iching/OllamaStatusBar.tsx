import React, { useState } from 'react';
import { Cpu, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import type { OllamaHealthResponse } from '../../types/rag';
import { useLocalAi } from '@/lib/local-ai';
import LocalAiCenter from '../local-ai/LocalAiCenter';
import { cn } from '@/lib/utils';

interface OllamaStatusBarProps {
  health: OllamaHealthResponse | null;
  loading: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  onRefresh: (customUrl?: string) => void;
}

export const OllamaStatusBar: React.FC<OllamaStatusBarProps> = ({
  health,
  loading,
  onRefresh,
}) => {
  const localAi = useLocalAi();
  const [aiCenterOpen, setAiCenterOpen] = useState(false);

  const ragReady = Boolean(health?.ragIndex?.ready);
  const ragCount = health?.ragIndex?.chunkCount ?? 0;
  const isLlmLoaded =
    (localAi.activeMode === 'webgpu_local' || localAi.activeMode === 'wasm_cpu') &&
    (localAi.status === 'ready' || localAi.status === 'generating') &&
    Boolean(localAi.loadedModelId);

  const statusLabel = loading
    ? 'Đang khởi tạo kho cổ thư...'
    : localAi.activeMode === 'webgpu_local' && isLlmLoaded
      ? `Chế độ 3 · AI WebGPU (${localAi.loadedModelId})`
      : localAi.activeMode === 'wasm_cpu' && isLlmLoaded
        ? `Chế độ 2 · AI CPU/WASM (${localAi.loadedModelId})`
        : 'Chế độ 1 · Động cơ Offline RAG (Miễn phí)';

  return (
    <>
      <div className="rounded-xl border border-border bg-card-soft/80 px-3.5 py-2.5 text-xs transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <span
                className={cn(
                  'inline-block size-2 rounded-full',
                  loading ? 'animate-pulse bg-amber-500' : 'bg-gold',
                )}
              />
              {statusLabel}
            </span>

            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.68rem]',
                ragReady
                  ? 'border-border-gold bg-background/75 text-gold-soft'
                  : 'border-border bg-background/50 text-muted-foreground',
              )}
            >
              <Database className="size-3" />
              {ragReady ? `Local RAG · ${ragCount} đoạn` : 'Local RAG · Offline'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAiCenterOpen(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border-gold bg-background px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-card"
            >
              <Cpu className="size-3 text-primary" />
              Trung tâm AI
            </button>

            <button
              type="button"
              onClick={() => onRefresh()}
              title="Làm mới chỉ mục cổ thư cục bộ"
              aria-label="Làm mới chỉ mục cổ thư cục bộ"
              className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
            >
              <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1.5 border-t border-border/70 pt-1.5 text-[0.7rem] text-muted-foreground">
          <ShieldCheck className="size-3.5 shrink-0 text-gold" />
          <span>
            Chế độ <strong>Zero Remote API</strong>: Lập quẻ Lục Hào, Chu Hy 0–6 hào động và tra cứu Chu Dịch 64 quẻ chạy 100% ngoại tuyến ngay trên trình duyệt.
          </span>
        </div>
      </div>

      {aiCenterOpen && (
        <LocalAiCenter open={aiCenterOpen} onClose={() => setAiCenterOpen(false)} />
      )}
    </>
  );
};

export default OllamaStatusBar;
