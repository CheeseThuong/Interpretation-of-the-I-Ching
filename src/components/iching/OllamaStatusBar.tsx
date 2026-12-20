import React from 'react';
import { BookOpenCheck, Database, RefreshCw } from 'lucide-react';
import type { OllamaHealthResponse } from '../../types/rag';
import { cn } from '@/lib/utils';

interface OllamaStatusBarProps {
  health: OllamaHealthResponse | null;
  loading: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  onRefresh: (customUrl?: string) => void;
}

/**
 * Natural scholarly status bar for Kinh Dịch Lục Hào.
 * Keeps zero AI/WebGPU/Ollama jargon visible to end users while showing Classical Corpus readiness.
 */
export const OllamaStatusBar: React.FC<OllamaStatusBarProps> = ({
  health,
  loading,
  onRefresh,
}) => {
  const ragReady = Boolean(health?.ragIndex?.ready);
  const ragCount = health?.ragIndex?.chunkCount ?? 0;

  return (
    <div className="rounded-xl border border-border bg-card-soft/80 px-3.5 py-2.5 text-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <span
              className={cn(
                'inline-block size-2 rounded-full',
                loading ? 'animate-pulse bg-primary' : 'bg-gold',
              )}
            />
            {loading ? 'Đang nạp thư viện cổ thư...' : 'Thư Viện Chu Dịch · Sẵn Sàng'}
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
            {ragReady ? `${ragCount} đoạn cổ thư` : 'Chu Dịch 64 Quẻ'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onRefresh()}
          title="Làm mới chỉ mục cổ thư"
          aria-label="Làm mới chỉ mục cổ thư"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
        >
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-1.5 border-t border-border/70 pt-1.5 text-[0.7rem] text-muted-foreground">
        <BookOpenCheck className="size-3.5 shrink-0 text-gold" />
        <span>
          An quẻ Lục Hào, phép Chu Hy 0–6 hào động và tra cứu 64 quẻ Kinh Dịch vận hành ổn định trên mọi thiết bị.
        </span>
      </div>
    </div>
  );
};

export default OllamaStatusBar;
