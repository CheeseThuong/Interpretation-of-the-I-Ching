import React, { useState } from 'react';
import { Check, Cloud, Copy, Cpu, Database, RefreshCw, Settings2 } from 'lucide-react';
import type { OllamaHealthResponse } from '../../types/rag';
import { getSavedOllamaUrl, saveCustomOllamaUrl } from '../../lib/ai/browserOllama';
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
  selectedModel,
  onSelectModel,
  onRefresh,
}) => {
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState(getSavedOllamaUrl);

  const isOnline = Boolean(health?.online);
  const mode = health?.mode ?? (isOnline ? 'local-ollama' : 'algorithmic-rag');
  const chatModels = health?.chatModels ?? [];
  const ragReady = Boolean(health?.ragIndex?.ready);
  const ragCount = health?.ragIndex?.chunkCount ?? 0;

  const statusLabel = loading
    ? 'Đang kết nối AI...'
    : mode === 'browser-ollama'
      ? 'Ollama Cục Bộ (Trực tiếp)'
      : mode === 'local-ollama'
        ? 'Ollama Cục Bộ (Online)'
        : mode === 'cloud-ai'
          ? 'Qwen Cloud AI (Sẵn sàng)'
          : 'Chế độ Thuật Toán & RAG';

  const handleCopyCommand = (cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveEndpoint = (e: React.FormEvent) => {
    e.preventDefault();
    saveCustomOllamaUrl(customUrlInput);
    setShowSettings(false);
    onRefresh(customUrlInput);
  };

  const corsCmd = `setx OLLAMA_ORIGINS "*" && ollama serve`;

  return (
    <div className="rounded-xl border border-border bg-card-soft/80 px-3.5 py-2.5 text-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Status Indicator + RAG Index Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <span
              className={cn(
                'inline-block size-2 rounded-full',
                loading
                  ? 'animate-pulse bg-amber-500'
                  : mode === 'cloud-ai'
                    ? 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.5)]'
                    : isOnline
                      ? 'bg-emerald-600 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                      : 'bg-gold',
              )}
            />
            {mode === 'cloud-ai' && <Cloud className="size-3.5 text-sky-500" />}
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
            {ragReady ? `RAG · ${ragCount} cổ tịch` : 'RAG · Mặc định'}
          </span>
        </div>

        {/* Model Selector + Settings + Refresh */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5">
            <Cpu className="size-3.5 text-muted-foreground" />
            <label htmlFor="ollama-model-select" className="sr-only">
              Chọn mô hình AI
            </label>
            <select
              id="ollama-model-select"
              value={selectedModel}
              onChange={(e) => onSelectModel(e.target.value)}
              disabled={chatModels.length === 0}
              className="h-7 w-auto min-w-[136px] rounded-lg border border-border bg-background px-2 py-0 text-xs font-medium text-foreground focus:border-gold disabled:opacity-65"
            >
              {chatModels.length > 0 ? (
                chatModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))
              ) : (
                <option value="algorithmic-rag">Chu Dịch RAG Engine</option>
              )}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            title="Cấu hình địa chỉ Ollama cục bộ / Tunnel"
            aria-label="Cấu hình địa chỉ Ollama"
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground',
              showSettings ? 'border-gold text-foreground' : 'border-border',
            )}
          >
            <Settings2 className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onRefresh(customUrlInput)}
            title="Kiểm tra lại kết nối AI"
            aria-label="Kiểm tra lại kết nối AI"
            className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
          >
            <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* Custom Ollama Endpoint Popover */}
      {showSettings && (
        <form
          onSubmit={handleSaveEndpoint}
          className="mt-2.5 space-y-2 border-t border-border/80 pt-2.5"
        >
          <div className="flex flex-col gap-1.5 sm:flex-row">
            <input
              type="text"
              placeholder="http://127.0.0.1:11434 hoặc https://...trycloudflare.com"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              className="h-8 flex-1 rounded-lg border border-input bg-background px-2.5 py-0 text-xs"
            />
            <button
              type="submit"
              className="h-8 shrink-0 rounded-lg bg-foreground px-3 text-xs font-semibold text-background dark:bg-gold dark:text-[#141210]"
            >
              Lưu & Kết nối
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[0.7rem] text-muted-foreground">
            <span>
              Muốn kết nối từ web Vercel về Ollama trên máy tính của bạn? Bật CORS cho Ollama:
            </span>
            <button
              type="button"
              onClick={() => handleCopyCommand(corsCmd)}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 font-mono text-[0.68rem] text-foreground hover:border-gold"
            >
              {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
              {copied ? 'Đã chép' : corsCmd}
            </button>
          </div>
        </form>
      )}

      {/* Subtle guidance only when purely in algorithmic mode */}
      {!loading && mode === 'algorithmic-rag' && !showSettings && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-1.5 text-[0.72rem] text-muted-foreground">
          <span>
            Đang dùng bộ luận <strong>Thuật Toán Chu Dịch & RAG Cổ Thư</strong>. Nhấn biểu tượng ⚙ nếu muốn nối tới Ollama cá nhân.
          </span>
        </div>
      )}
    </div>
  );
};

export default OllamaStatusBar;
