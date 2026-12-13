import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import { runUnifiedAiInterpretation } from '@/lib/ai/unifiedAiClient';
import type { UnifiedAiModuleMode } from '@/lib/ai/modulePrompts';
import {
  buildAiCacheKey,
  getCachedAiReading,
  subscribeDeviceCache,
} from '@/lib/storage/deviceCache';
import { cn } from '@/lib/utils';

interface ModuleAiAdvisorProps {
  mode: UnifiedAiModuleMode;
  scopeId: string;
  subKey?: string;
  title: string;
  subtitle?: string;
  buttonLabel?: string;
  profileId?: string;
  chartId?: string;
  targetYear?: number;
  buildContext: () => string;
  userRequest: string;
  maxTokens?: number;
  className?: string;
}

export const ModuleAiAdvisor: React.FC<ModuleAiAdvisorProps> = ({
  mode,
  scopeId,
  subKey = 'default',
  title,
  subtitle,
  buttonLabel = 'Luận giải AI chuyên sâu',
  profileId,
  chartId,
  targetYear,
  buildContext,
  userRequest,
  maxTokens = 4096,
  className,
}) => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cachedMeta, setCachedMeta] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cacheKey = buildAiCacheKey({ scopeId, module: mode, subKey, targetYear });

  // Hydrate instantly from IndexedDB device cache + stay synced across browser tabs
  useEffect(() => {
    let active = true;
    const loadFromCache = async () => {
      const hit = await getCachedAiReading(cacheKey);
      if (!active) return;
      if (hit?.content) {
        setContent(hit.content);
        setCachedMeta(`Đã lưu trên thiết bị · ${new Date(hit.updatedAt).toLocaleString('vi-VN')}`);
      } else {
        setContent('');
        setCachedMeta(null);
      }
      setError(null);
    };
    void loadFromCache();
    const unsub = subscribeDeviceCache((kind) => {
      if (kind === 'readings' || kind === 'all') void loadFromCache();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [cacheKey]);

  const handleRun = async (forceRefresh = false) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setError(null);
    if (forceRefresh) setContent('');

    try {
      const res = await runUnifiedAiInterpretation({
        mode,
        scopeId,
        subKey,
        title,
        profileId,
        chartId,
        targetYear,
        contextMarkdown: buildContext(),
        userRequest,
        maxTokens,
        forceRefresh,
        signal: ctrl.signal,
        onDelta: (cleanFull) => {
          setContent(cleanFull);
        },
      });
      setContent(res.content);
      setCachedMeta(
        res.fromCache
          ? 'Đọc từ bộ nhớ đệm trên thiết bị'
          : `Đã tự động lưu trên thiết bị (${(res.durationMs / 1000).toFixed(1)}s)`,
      );
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể kết nối máy chủ AI lúc này. Vui lòng thử lại.',
        );
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  return (
    <section className={cn('oriental-card-gold space-y-3.5 p-5', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-heading text-base font-bold text-foreground">
              <Sparkles className="size-4 text-gold" aria-hidden="true" />
              {title}
            </span>
            {cachedMeta && !loading && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border-gold bg-accent px-2.5 py-0.5 text-[11px] font-medium text-gold-soft">
                <BookmarkCheck className="size-3" aria-hidden="true" />
                {cachedMeta}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-1 mb-0 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {loading ? (
            <Button size="sm" variant="destructive" onClick={handleStop} className="text-xs">
              <Square className="mr-1.5 size-3" />
              Dừng
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                onClick={() => void handleRun(Boolean(content))}
                className="bg-primary text-xs font-semibold text-primary-foreground hover:opacity-92"
              >
                {content ? (
                  <>
                    <RefreshCw className="mr-1.5 size-3.5" />
                    Luận giải lại
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1.5 size-3.5" />
                    {buttonLabel}
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-border-gold bg-card px-3.5 py-2.5 text-xs text-foreground">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          <span>AI đang tổng hợp dữ kiện và viết bài giải thích ngọn ngành...</span>
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">Chưa thể hoàn tất luận giải AI</div>
              <p className="mt-0.5 mb-0">{error}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleRun(true)}
            className="border-destructive/40 text-xs text-destructive hover:bg-destructive/15"
          >
            <RefreshCw className="mr-1.5 size-3.5" />
            Thử lại
          </Button>
        </div>
      )}

      {content ? (
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <MarkdownRenderer content={content} />
        </div>
      ) : (
        !loading &&
        !error && (
          <div className="rounded-xl border border-dashed border-border-gold bg-card/50 p-4 text-xs text-muted-foreground">
            Nhấn <strong>{buttonLabel}</strong> để AI phân tích ngọn ngành theo mạch nhân – quả, giải nghĩa thuật ngữ sang ngôn ngữ đời thường và tự động lưu vào bộ nhớ thiết bị.
          </div>
        )
      )}
    </section>
  );
};

export default ModuleAiAdvisor;

