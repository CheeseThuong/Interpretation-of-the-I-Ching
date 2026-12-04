import React, { useState } from 'react';
import { Check, Copy, Cpu, Database, RefreshCw } from 'lucide-react';
import type { OllamaHealthResponse } from '../../types/rag';
import { cn } from '@/lib/utils';

interface OllamaStatusBarProps {
  health: OllamaHealthResponse | null;
  loading: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  onRefresh: () => void;
}

export const OllamaStatusBar: React.FC<OllamaStatusBarProps> = ({
  health,
  loading,
  selectedModel,
  onSelectModel,
  onRefresh,
}) => {
  const [copied, setCopied] = useState(false);

  const isOnline = Boolean(health?.online);
  const chatModels = health?.chatModels ?? [];
  const ragReady = Boolean(health?.ragIndex?.ready);
  const ragCount = health?.ragIndex?.chunkCount ?? 0;

  const handleCopyCommand = (cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const fallbackCmd = `ollama serve && ollama pull ${selectedModel || 'qwen3:8b'}`;

  return (
    <div className="rounded-xl border border-border bg-card-soft/75 px-3.5 py-2.5 text-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Status Indicator + RAG Index Badge */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <span
              className={cn(
                'inline-block size-2 rounded-full',
                loading
                  ? 'animate-pulse bg-amber-500'
                  : isOnline
                    ? 'bg-emerald-600 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                    : 'bg-amber-600 dark:bg-amber-400',
              )}
            />
            Ollama {loading ? 'Đang kiểm tra...' : isOnline ? 'Online' : 'Offline'}
          </span>

          <span
            title={
              ragReady
                ? `Đã nạp ${ragCount} đoạn kinh văn & cổ thư (${health?.ragIndex.hasVectors ? 'Vector + Lexical' : 'Lexical'})`
                : 'Chưa chạy npm run ingest'
            }
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem]',
              ragReady
                ? 'border-border-gold bg-background/70 text-gold-soft'
                : 'border-border bg-background/50 text-muted-foreground',
            )}
          >
            <Database className="size-3" />
            {ragReady ? `RAG · ${ragCount} mục` : 'RAG · Chưa nạp'}
          </span>
        </div>

        {/* Model Selector + Refresh */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5">
            <Cpu className="size-3.5 text-muted-foreground" />
            <label htmlFor="ollama-model-select" className="sr-only">
              Chọn mô hình Qwen
            </label>
            <select
              id="ollama-model-select"
              value={selectedModel}
              onChange={(e) => onSelectModel(e.target.value)}
              disabled={!isOnline || chatModels.length === 0}
              className="h-7 w-auto min-w-[132px] rounded-lg border border-border bg-background px-2.5 py-0 text-xs font-medium text-foreground focus:border-gold disabled:opacity-60"
            >
              {chatModels.length > 0 ? (
                chatModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))
              ) : (
                <option value={selectedModel || 'qwen3:8b'}>
                  {selectedModel || 'qwen3:8b'}
                </option>
              )}
            </select>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            title="Kiểm tra lại kết nối Ollama"
            aria-label="Kiểm tra lại kết nối Ollama"
            className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
          >
            <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* 1-Line Resilience Guidance when Ollama is offline or model missing */}
      {!loading && (!isOnline || health?.guideLine) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-[0.74rem] text-muted-foreground">
          <span>
            {health?.guideLine ||
              `Bật AI local để luận giải: chạy "${fallbackCmd}" trong terminal (phần tra cứu Kinh Dịch tĩnh bên trái vẫn hoạt động bình thường).`}
          </span>
          <button
            type="button"
            onClick={() => handleCopyCommand(fallbackCmd)}
            className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-background px-2 py-0.5 font-mono text-[0.7rem] text-foreground hover:border-gold"
          >
            {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
            {copied ? 'Đã chép' : 'Chép lệnh'}
          </button>
        </div>
      )}
    </div>
  );
};

export default OllamaStatusBar;

