import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Cloud, Cpu, Eye, EyeOff, KeyRound, Loader2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import {
  getCloudAiRequestHeaders,
  loadClientCloudAiSettings,
  saveClientCloudAiSettings,
  type ClientCloudAiSettings,
  type ClientCloudProvider,
} from '@/lib/ai/clientCloudSettings';
import type { OllamaHealthResponse } from '@/types/rag';

interface CloudAiSettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

const PROVIDER_META: Record<
  ClientCloudProvider,
  { label: string; placeholderModel: string; hint: string; keyPlaceholder: string }
> = {
  'server-default': {
    label: 'Mặc định máy chủ (Vercel Cloud / Ollama Local)',
    placeholderModel: 'Tự động theo máy chủ',
    hint: 'Tự động sử dụng biến môi trường GROQ_API_KEY / QWEN_API_KEY trên Vercel hoặc Ollama cục bộ.',
    keyPlaceholder: '',
  },
  groq: {
    label: 'Groq Cloud — Qwen3-32B (Tốc độ cao, có gói miễn phí)',
    placeholderModel: 'qwen/qwen3-32b',
    hint: 'Lấy khóa miễn phí tại console.groq.com/keys. Chạy Qwen3-32B trực tiếp qua Vercel không cần máy local.',
    keyPlaceholder: 'gsk_...',
  },
  dashscope: {
    label: 'Alibaba Qwen Cloud (DashScope International)',
    placeholderModel: 'qwen-plus',
    hint: 'Dùng khóa API từ Model Studio / DashScope chính chủ Alibaba Cloud.',
    keyPlaceholder: 'sk-...',
  },
  openrouter: {
    label: 'OpenRouter — Qwen Cloud',
    placeholderModel: 'qwen/qwen3-32b',
    hint: 'Hỗ trợ qwen/qwen3-32b và qwen/qwen3-8b:free tại openrouter.ai/keys.',
    keyPlaceholder: 'sk-or-v1-...',
  },
  custom: {
    label: 'Endpoint OpenAI-Compatible tùy chỉnh (HTTPS)',
    placeholderModel: 'qwen3-32b',
    hint: 'Nhập Base URL HTTPS (vd: https://api.example.com/v1) và API Key tương ứng.',
    keyPlaceholder: 'sk-...',
  },
};

const CloudAiSettingsDialog: React.FC<CloudAiSettingsDialogProps> = ({ open, onClose }) => {
  const [form, setForm] = useState<ClientCloudAiSettings>(() => loadClientCloudAiSettings());
  const [showKey, setShowKey] = useState(false);
  const [health, setHealth] = useState<OllamaHealthResponse | null>(null);
  const [checking, setChecking] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const checkHealth = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/ai/health', {
        headers: getCloudAiRequestHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        setHealth((await res.json()) as OllamaHealthResponse);
      }
    } catch {
      // ignore network error
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/ai/health', {
      headers: getCloudAiRequestHeaders(),
      cache: 'no-store',
    })
      .then((res) => (res.ok ? (res.json() as Promise<OllamaHealthResponse>) : null))
      .then((data) => {
        if (active && data) setHealth(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const meta = PROVIDER_META[form.provider];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveClientCloudAiSettings(form);
    setSavedNotice(true);
    void checkHealth();
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-ai-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-gold bg-card p-6 text-foreground shadow-[var(--shadow-soft)]">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-primary uppercase">
              <Cloud className="size-3.5" aria-hidden="true" />
              Kết Nối Mô Hình AI Trực Tuyến (Vercel Cloud)
            </div>
            <h2 id="cloud-ai-dialog-title" className="mt-1 font-heading text-xl font-bold text-foreground">
              Cấu Hình Qwen AI Runtime
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại cấu hình AI"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card-soft text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Live Status Banner */}
        <div className="mt-4 rounded-xl border border-border bg-card-soft/70 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-semibold text-foreground">
              {health?.mode === 'cloud-ai' ? (
                <Cloud className="size-4 text-primary" aria-hidden="true" />
              ) : (
                <Cpu className="size-4 text-gold" aria-hidden="true" />
              )}
              {checking
                ? 'Đang kiểm tra kết nối máy chủ AI...'
                : health?.mode === 'cloud-ai'
                  ? `Cloud AI Đang Hoạt Động (${health.configuredChatModel})`
                  : health?.mode === 'local-ollama'
                    ? `Ollama Local Đang Hoạt Động (${health.configuredChatModel})`
                    : 'Chế độ Thuật Toán & Cổ Thư RAG (Chưa kết nối Cloud AI)'}
            </span>
            <button
              type="button"
              onClick={() => void checkHealth()}
              disabled={checking}
              aria-label="Kiểm tra lại kết nối AI"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:border-gold disabled:opacity-50"
            >
              {checking ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
              Kiểm tra
            </button>
          </div>
          {health?.guideLine && (
            <p className="mt-2 mb-0 leading-relaxed text-muted-foreground">{health.guideLine}</p>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label htmlFor="cloud-ai-provider" className="mb-1.5 block text-xs font-semibold text-foreground">
              Nguồn mô hình AI
            </label>
            <select
              id="cloud-ai-provider"
              value={form.provider}
              onChange={(e) => {
                const nextProvider = e.target.value as ClientCloudProvider;
                setForm((prev) => ({
                  ...prev,
                  provider: nextProvider,
                  model:
                    nextProvider === 'server-default'
                      ? ''
                      : PROVIDER_META[nextProvider].placeholderModel,
                }));
              }}
              className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground"
            >
              <option value="server-default">{PROVIDER_META['server-default'].label}</option>
              <option value="groq">{PROVIDER_META.groq.label}</option>
              <option value="dashscope">{PROVIDER_META.dashscope.label}</option>
              <option value="openrouter">{PROVIDER_META.openrouter.label}</option>
              <option value="custom">{PROVIDER_META.custom.label}</option>
            </select>
            <p className="mt-1.5 text-xs text-muted-foreground">{meta.hint}</p>
          </div>

          {form.provider !== 'server-default' && (
            <>
              {form.provider === 'custom' && (
                <div>
                  <label htmlFor="cloud-ai-baseurl" className="mb-1.5 block text-xs font-semibold text-foreground">
                    Base URL (HTTPS OpenAI-Compatible)
                  </label>
                  <input
                    id="cloud-ai-baseurl"
                    type="url"
                    required
                    value={form.baseUrl}
                    onChange={(e) => setForm((p) => ({ ...p, baseUrl: e.target.value }))}
                    placeholder="https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </div>
              )}

              <div>
                <label htmlFor="cloud-ai-key" className="mb-1.5 block text-xs font-semibold text-foreground">
                  API Key cá nhân (chỉ lưu trên trình duyệt của bạn)
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="cloud-ai-key"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    value={form.apiKey}
                    onChange={(e) => setForm((p) => ({ ...p, apiKey: e.target.value }))}
                    placeholder={meta.keyPlaceholder}
                    style={{ paddingLeft: '2.4rem', paddingRight: '2.6rem' }}
                    className="w-full rounded-xl border border-input bg-background py-2.5 text-sm text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
                    className="absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                  >
                    {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="cloud-ai-model" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Tên mô hình Qwen (tùy chọn)
                </label>
                <input
                  id="cloud-ai-model"
                  type="text"
                  value={form.model}
                  onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
                  placeholder={meta.placeholderModel}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground"
                />
              </div>
            </>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-border bg-card-soft/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <strong>Bảo mật:</strong> Khóa cá nhân lưu cục bộ trên trình duyệt này và chỉ truyền qua HTTPS
              khi gửi yêu cầu luận giải. Nếu bạn đã thêm <code>GROQ_API_KEY</code> hoặc{' '}
              <code>QWEN_API_KEY</code> trong Vercel Environment Variables, mọi khách truy cập web đều chạy
              AI tự động mà không cần nhập khóa.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {savedNotice && (
              <span className="mr-auto inline-flex items-center gap-1 text-xs font-medium text-primary">
                <CheckCircle2 className="size-4" aria-hidden="true" /> Đã lưu cấu hình
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-border bg-card-soft px-4 text-sm font-medium text-foreground hover:border-gold"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-92"
            >
              Lưu &amp; Áp dụng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CloudAiSettingsDialog;
