import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  RefreshCw,
  ScrollText,
  Send,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  RoyalCornerFiligree,
  TuongVanCornerWatermark,
} from '@/components/ui/RoyalWatermarks';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import { runUnifiedAiInterpretation } from '@/lib/ai/unifiedAiClient';
import { runOfflineSmartRagSynthesis } from '@/lib/ai/offlineSmartRagEngine';
import type { UnifiedAiModuleMode } from '@/lib/ai/modulePrompts';
import type { AnnualDomainKey, PalaceKey, ZiWeiChart } from '@/lib/ziwei';
import {
  buildAiCacheKey,
  getCachedAiReading,
  subscribeDeviceCache,
} from '@/lib/storage/deviceCache';
import { zenAudioManager } from '@/lib/audio/zenAudioManager';
import { cn } from '@/lib/utils';

interface ModuleAiAdvisorProps {
  mode: UnifiedAiModuleMode;
  scopeId: string;
  subKey?: string;
  title: string;
  subtitle?: string;
  buttonLabel?: string;
  emptyHint?: string;
  profileId?: string;
  chartId?: string;
  chart?: ZiWeiChart;
  palaceKey?: PalaceKey;
  annualDomainKey?: AnnualDomainKey;
  targetYear?: number;
  buildContext: () => string;
  userRequest: string;
  maxTokens?: number;
  postProcessText?: (raw: string) => string;
  className?: string;
}

interface FollowUpEntry {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
}

export const ModuleAiAdvisor: React.FC<ModuleAiAdvisorProps> = ({
  mode,
  scopeId,
  subKey = 'default',
  title,
  subtitle,
  buttonLabel = 'Xem luận giải chuyên sâu',
  emptyHint,
  profileId,
  chartId,
  chart,
  palaceKey,
  annualDomainKey,
  targetYear,
  buildContext,
  userRequest,
  maxTokens = 4096,
  postProcessText,
  className,
}) => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cachedMeta, setCachedMeta] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Follow-up contextual Q&A state
  const [followUpInput, setFollowUpInput] = useState('');
  const [followUps, setFollowUps] = useState<FollowUpEntry[]>([]);
  const [followUpLoading, setFollowUpLoading] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const postProcessRef = useRef(postProcessText);
  useEffect(() => {
    postProcessRef.current = postProcessText;
  }, [postProcessText]);
  const cacheKey = buildAiCacheKey({ scopeId, module: mode, subKey, targetYear });
  const qaCacheKey = `${cacheKey}::qa`;

  // Hydrate instantly from IndexedDB device cache + stay synced across browser tabs
  useEffect(() => {
    let active = true;
    const loadFromCache = async () => {
      const [hit, qaHit] = await Promise.all([
        getCachedAiReading(cacheKey),
        getCachedAiReading(qaCacheKey),
      ]);
      if (!active) return;
      if (hit?.content) {
        setContent(postProcessRef.current ? postProcessRef.current(hit.content) : hit.content);
        setCachedMeta(`Đã lưu trên thiết bị · ${new Date(hit.updatedAt).toLocaleString('vi-VN')}`);
      } else {
        setContent('');
        setCachedMeta(null);
      }
      if (qaHit?.content) {
        try {
          const parsed = JSON.parse(qaHit.content) as FollowUpEntry[];
          if (Array.isArray(parsed)) setFollowUps(parsed);
        } catch {
          setFollowUps([]);
        }
      } else {
        setFollowUps([]);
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
  }, [cacheKey, qaCacheKey]);

  const handleRun = async (forceRefresh = false) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    zenAudioManager.playSfx('click');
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
        chart,
        palaceKey,
        annualDomainKey,
        targetYear,
        contextMarkdown: buildContext(),
        userRequest,
        maxTokens,
        forceRefresh,
        signal: ctrl.signal,
        onDelta: (cleanFull) => {
          setContent(postProcessText ? postProcessText(cleanFull) : cleanFull);
        },
      });
      setContent(postProcessText ? postProcessText(res.content) : res.content);
      setCachedMeta(
        res.fromCache
          ? 'Đã lưu trên thiết bị'
          : `Đã tự động lưu trên thiết bị (${(res.durationMs / 1000).toFixed(1)}s)`,
      );
      zenAudioManager.playSfx('complete');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        // Zero-error graceful deterministic fallback
        try {
          const fallback = await runOfflineSmartRagSynthesis({
            mode,
            title,
            contextMarkdown: buildContext(),
            userRequest,
            chart,
            palaceKey,
            annualDomainKey,
            signal: ctrl.signal,
          });
          setContent(postProcessText ? postProcessText(fallback.content) : fallback.content);
          setCachedMeta('Đã tổng hợp từ dữ kiện lá số & cổ thư');
          zenAudioManager.playSfx('complete');
        } catch {
          setError('Không thể hoàn tất bài tổng hợp lúc này, vui lòng thử lại sau giây lát.');
        }
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setLoading(false);
  };

  const handleCopyMarkdown = async () => {
    if (!content.trim()) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      zenAudioManager.playSfx('complete');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleAskFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || followUpLoading) return;

    zenAudioManager.playSfx('click');
    setFollowUpLoading(true);
    setFollowUpInput('');

    try {
      const qaContext = `${buildContext()}\n\nBÀI LUẬN CHÍNH ĐANG MỞ:\n${content.slice(0, 1800)}`;
      const res = await runUnifiedAiInterpretation({
        mode: 'expert_chat',
        scopeId: `${scopeId}_followup`,
        subKey: `${subKey}_${Date.now()}`,
        title: `Hỏi đáp: ${q.slice(0, 60)}`,
        profileId,
        chartId,
        chart,
        palaceKey,
        rawQuestion: q,
        targetYear,
        contextMarkdown: qaContext,
        userRequest: q,
        forceRefresh: true,
      });

      const entry: FollowUpEntry = {
        id: `qa_${Date.now()}`,
        question: q,
        answer: res.content,
        createdAt: new Date().toISOString(),
      };
      const next = [...followUps, entry];
      setFollowUps(next);

      const { saveCachedAiReading } = await import('@/lib/storage/deviceCache');
      await saveCachedAiReading({
        cacheKey: qaCacheKey,
        profileId,
        chartId,
        module: 'expert_chat',
        subKey: `${subKey}_qa`,
        title: `Hỏi đáp mở rộng · ${title}`,
        targetYear,
        content: JSON.stringify(next),
      });
      zenAudioManager.playSfx('complete');
    } finally {
      setFollowUpLoading(false);
    }
  };

  return (
    <section className={cn('oriental-card-gold relative overflow-hidden space-y-4 p-4 sm:p-5', className)}>
      <TuongVanCornerWatermark position="top-right" className="opacity-[0.045] dark:opacity-[0.06]" />
      <RoyalCornerFiligree position="bottom-left" />
      <div className="relative z-[1] flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ScrollText className="size-4 shrink-0 text-gold" aria-hidden="true" />
            <h3 className="m-0 font-heading text-base font-bold text-foreground">{title}</h3>
            {cachedMeta && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-accent px-2.5 py-0.5 text-[11px] font-medium text-gold-soft">
                <BookmarkCheck className="size-3" aria-hidden="true" />
                {cachedMeta}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="m-0 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {content && !loading && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleCopyMarkdown()}
              className="min-h-[44px] text-xs"
            >
              {copied ? <Check className="mr-1.5 size-3.5 text-gold" /> : <Copy className="mr-1.5 size-3.5" />}
              {copied ? 'Đã sao chép' : 'Sao chép'}
            </Button>
          )}
          {loading ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={handleStop}
              className="min-h-[44px] text-xs"
            >
              <Square className="mr-1.5 size-3.5" />
              Dừng
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant={content ? 'outline' : 'default'}
              onClick={() => void handleRun(Boolean(content))}
              className="min-h-[44px] text-xs"
            >
              {content ? (
                <>
                  <RefreshCw className="mr-1.5 size-3.5" />
                  Luận giải lại
                </>
              ) : (
                <>
                  <BookOpen className="mr-1.5 size-3.5" aria-hidden="true" />
                  {buttonLabel}
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="relative z-[1] flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cinnabar/45 bg-cinnabar-soft p-3 text-xs text-cinnabar-text">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleRun(true)}
            className="min-h-[44px] text-xs"
          >
            Thử lại
          </Button>
        </div>
      )}

      {loading && (
        <div className="relative z-[1] space-y-2.5">
          <div className="ai-thinking-halo flex items-center gap-2 rounded-xl border border-gold/45 bg-card-soft/70 px-3.5 py-2.5 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Đang tổng hợp luận giải và đối chiếu cổ thư...</span>
          </div>
          {!content && (
            <div className="space-y-2.5 rounded-xl border border-border bg-card p-4">
              <div className="royal-skeleton h-5 w-1/2 rounded-md" />
              <div className="royal-skeleton h-3.5 w-full rounded-md" />
              <div className="royal-skeleton h-3.5 w-10/12 rounded-md" />
              <div className="royal-skeleton h-3.5 w-4/5 rounded-md" />
            </div>
          )}
        </div>
      )}

      {content ? (
        <div className="relative z-[1] space-y-4">
          <div className="long-reading-section relative overflow-hidden rounded-xl border border-border bg-card p-4 sm:p-6">
            <RoyalCornerFiligree position="top-right" className="size-20" />
            <div className="editorial-reading-prose relative z-[1]">
              <MarkdownRenderer content={content} streaming={loading} />
            </div>
          </div>

          {/* Contextual Follow-up Q&A Box */}
          <div className="space-y-3 rounded-xl border border-border-gold bg-card-soft/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <MessageSquare className="size-4 text-primary" aria-hidden="true" />
              <span>Hỏi đáp tiếp nối theo đúng ngữ cảnh bài luận này</span>
            </div>

            {followUps.length > 0 && (
              <div className="space-y-3">
                {followUps.map((qa) => (
                  <div key={qa.id} className="space-y-2 rounded-xl border border-border bg-card p-3.5 text-xs">
                    <div className="font-semibold text-primary">Câu hỏi của bạn: “{qa.question}”</div>
                    <div className="editorial-reading-prose">
                      <MarkdownRenderer content={qa.answer} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={(e) => void handleAskFollowUp(e)} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                placeholder="Gõ câu hỏi riêng của bạn (VD: Năm nay tôi nên tập trung sự nghiệp hay tài chính?)..."
                className="min-h-[44px] flex-1 bg-background text-base sm:text-sm"
                disabled={followUpLoading}
              />
              <Button
                type="submit"
                size="sm"
                disabled={followUpLoading || !followUpInput.trim()}
                className="min-h-[44px] shrink-0 px-4 text-xs"
              >
                {followUpLoading ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Send className="mr-1.5 size-3.5" />
                )}
                Hỏi tiếp
              </Button>
            </form>
          </div>
        </div>
      ) : (
        !loading &&
        !error && (
          <div className="relative z-[1] rounded-xl border border-dashed border-border-gold/70 bg-card-soft/40 p-4 text-xs leading-relaxed text-muted-foreground">
            {emptyHint ?? (
              <>
                Nhấn <strong>{buttonLabel}</strong> để biên soạn bài luận giải đa tầng (căn cứ trọn 100% sao bản cung, Ngũ hành cung vị, Tam phương tứ chính, Phi Tinh Tứ Hóa, Sao Lưu & phương pháp chế hóa ứng tượng) và tự động lưu vào bộ nhớ thiết bị.
              </>
            )}
          </div>
        )
      )}
    </section>
  );
};

export default ModuleAiAdvisor;
