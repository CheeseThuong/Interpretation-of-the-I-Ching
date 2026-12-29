import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import {
  buildFullNatalReport,
  runConsistencyValidation,
  type PalaceKey,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { runUnifiedAiInterpretation } from '@/lib/ai/unifiedAiClient';
import {
  buildMenhPalaceContext,
  buildPalaceDeepContext,
  buildReportChapterContext,
} from '@/lib/ai/ziweiContextBuilder';
import {
  buildAiCacheKey,
  getCachedAiReading,
  subscribeDeviceCache,
} from '@/lib/storage/deviceCache';
import { zenAudioManager } from '@/lib/audio/zenAudioManager';
import { cn } from '@/lib/utils';

interface AdvancedReportViewProps {
  chart: ZiWeiChart;
  profileId?: string;
  baziNarrative?: string;
  onJumpToPalace: (key: PalaceKey) => void;
}

interface ReportChapterSpec {
  id: string;
  index: number; // 1..12
  title: string;
  subtitle: string;
  palaceKey?: PalaceKey;
  focusPalaces?: PalaceKey[];
  instruction: string;
}

/**
 * Deterministic 12-Chapter State Machine Specification (PHẦN 4.2).
 * Maps cleanly to all 12 palaces + overall synthesis so "Tiếp tục luận giải" ALWAYS
 * advances to exact `nextChapterIndex` without ever echoing user commands.
 */
const TWELVE_REPORT_CHAPTERS: readonly ReportChapterSpec[] = [
  {
    id: 'ch01_menh',
    index: 1,
    title: 'Chương 1 · Cung Mệnh & Cốt Cách Bản Thân',
    subtitle: 'Khí chất, nội tâm, lối tư duy, chính tinh – phụ tinh tọa thủ và hướng rèn luyện bản thân',
    palaceKey: 'menh',
    focusPalaces: ['menh'],
    instruction: 'Phân tích chuyên sâu Cung Mệnh: bản chất con người, sao tọa thủ, Vòng Tràng Sinh và lộ trình rèn luyện.',
  },
  {
    id: 'ch02_phumau',
    index: 2,
    title: 'Chương 2 · Cung Phụ Mẫu & Nền Tảng Thế Hệ Trước',
    subtitle: 'Tương quan với cha mẹ, người dẫn dắt, cấp trên trực tiếp và môi trường giáo dục gốc',
    palaceKey: 'phu_mau',
    focusPalaces: ['phu_mau', 'tat_ach'],
    instruction: 'Phân tích Cung Phụ Mẫu: mối quan hệ với gia đình gốc, cấp trên và cách tiếp nhận nâng đỡ.',
  },
  {
    id: 'ch03_phucduc',
    index: 3,
    title: 'Chương 3 · Cung Phúc Đức & Đời Sống Tinh Thần',
    subtitle: 'Tâm an, nội lực hồi phục tinh thần, phúc phần gia đạo và chiều sâu giá trị sống',
    palaceKey: 'phuc_duc',
    focusPalaces: ['phuc_duc', 'tai_bach'],
    instruction: 'Phân tích Cung Phúc Đức: trạng thái nội tâm, sức chịu áp lực tinh thần và cách bồi dưỡng tâm an.',
  },
  {
    id: 'ch04_dientrach',
    index: 4,
    title: 'Chương 4 · Cung Điền Trạch & Nền Tảng Tài Sản Cố Định',
    subtitle: 'Nhà cửa, không gian sống, nếp gia đình và chiến lược tích sản bền vững',
    palaceKey: 'dien_trach',
    focusPalaces: ['dien_trach', 'tu_tuc'],
    instruction: 'Phân tích Cung Điền Trạch: khả năng an cư, tích lũy tài sản cố định và giữ hòa khí gia đình.',
  },
  {
    id: 'ch05_quanloc',
    index: 5,
    title: 'Chương 5 · Cung Quan Lộc & Con Đường Sự Nghiệp',
    subtitle: 'Năng lực chuyên môn, môi trường công việc phù hợp, thăng tiến và uy tín nghề nghiệp',
    palaceKey: 'quan_loc',
    focusPalaces: ['quan_loc', 'menh', 'tai_bach'],
    instruction: 'Phân tích Cung Quan Lộc: sở trường công việc, hướng sự nghiệp phù hợp và cách bứt phá bền vững.',
  },
  {
    id: 'ch06_noboc',
    index: 6,
    title: 'Chương 6 · Cung Nô Bộc & Mạng Lưới Cộng Sự – Đối Tác',
    subtitle: 'Bạn bè, đồng nghiệp, khách hàng, cộng sự và nguyên tắc chọn người đồng hành',
    palaceKey: 'no_boc',
    focusPalaces: ['no_boc', 'huynh_de'],
    instruction: 'Phân tích Cung Nô Bộc: cách hợp tác với đồng nghiệp, khách hàng và giữ ranh giới tin cậy.',
  },
  {
    id: 'ch07_thiendi',
    index: 7,
    title: 'Chương 7 · Cung Thiên Di & Không Gian Xã Hội Bên Ngoài',
    subtitle: 'Hình ảnh trước cộng đồng, cơ hội đi xa, giao tiếp xã hội và khả năng thích nghi',
    palaceKey: 'thien_di',
    focusPalaces: ['thien_di', 'menh'],
    instruction: 'Phân tích Cung Thiên Di: sức hút xã hội, triển vọng mở rộng bên ngoài và lưu ý khi di chuyển.',
  },
  {
    id: 'ch08_tatach',
    index: 8,
    title: 'Chương 8 · Cung Tật Ách & Nhịp Dưỡng Sinh – Sức Bền',
    subtitle: 'Cách cơ thể phản ứng với căng thẳng, điểm cần chăm sóc và thói quen phục hồi sức bền',
    palaceKey: 'tat_ach',
    focusPalaces: ['tat_ach', 'phu_mau'],
    instruction: 'Phân tích Cung Tật Ách: nhịp sức khỏe tổng quát, quản trị stress và lối sống dưỡng sinh lành mạnh (không chẩn đoán y khoa).',
  },
  {
    id: 'ch09_taibach',
    index: 9,
    title: 'Chương 9 · Cung Tài Bạch & Chiến Lược Tài Chính',
    subtitle: 'Cách tạo dòng tiền, năng lực quản lý tài chính, tích lũy và phòng ngừa thất thoát',
    palaceKey: 'tai_bach',
    focusPalaces: ['tai_bach', 'phuc_duc', 'quan_loc'],
    instruction: 'Phân tích Cung Tài Bạch: thói quen tiền bạc, thế mạnh kiếm tiền và kỷ luật giữ của lâu dài.',
  },
  {
    id: 'ch10_tutuc',
    index: 10,
    title: 'Chương 10 · Cung Tử Tức & Thế Hệ Kế Cận – Sáng Tạo',
    subtitle: 'Con cái, thế hệ kế cận, học trò và những “đứa con tinh thần” / dự án dài hạn',
    palaceKey: 'tu_tuc',
    focusPalaces: ['tu_tuc', 'dien_trach'],
    instruction: 'Phân tích Cung Tử Tức: phong cách đồng hành với con cái, thế hệ trẻ và các dự án sáng tạo.',
  },
  {
    id: 'ch11_phuthe',
    index: 11,
    title: 'Chương 11 · Cung Phu Thê & Tình Duyên – Hôn Nhân',
    subtitle: 'Kỳ vọng bạn đời, nhịp cảm xúc lứa đôi, điểm cộng hưởng và cách giữ hòa hợp lâu dài',
    palaceKey: 'phu_the',
    focusPalaces: ['phu_the', 'quan_loc', 'phuc_duc'],
    instruction: 'Phân tích Cung Phu Thê: đặc trưng tình cảm, hôn nhân và nguyên tắc thấu hiểu bạn đời.',
  },
  {
    id: 'ch12_huynhde',
    index: 12,
    title: 'Chương 12 · Cung Huynh Đệ & Tổng Kết Chiến Lược 12 Cung',
    subtitle: 'Anh chị em, đồng đội ngang hàng và đúc kết chiến lược hành động tổng thể cho lá số',
    palaceKey: 'huynh_de',
    focusPalaces: ['huynh_de', 'no_boc', 'menh'],
    instruction: 'Phân tích Cung Huynh Đệ kết hợp tổng kết toàn bộ mạch 12 chương thành 3 ưu tiên sống dài hạn.',
  },
];

type ChapterState = 'idle' | 'streaming' | 'done' | 'error';

interface ChapterReadingRecord {
  sectionId: string;
  state: ChapterState;
  markdown: string;
  durationMs?: number;
  errorMessage?: string;
  fromCache?: boolean;
}

type ReportSectionTab = 'orchestrator' | 'part1' | 'part2' | 'part3' | 'part4_axes' | 'part4_chapters' | 'part5_6';

export const AdvancedReportView: React.FC<AdvancedReportViewProps> = ({
  chart,
  profileId,
  baziNarrative,
  onJumpToPalace,
}) => {
  const report = useMemo(() => buildFullNatalReport(chart, baziNarrative), [chart, baziNarrative]);
  const [activeTab, setActiveTab] = useState<ReportSectionTab>('orchestrator');
  const [expandedPalaces, setExpandedPalaces] = useState<Record<string, boolean>>({ menh: true });
  const [tierVisibility, setTierVisibility] = useState({ tier2: true, tier3: true, tier4: false });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 12-Chapter State Machine backed by IndexedDB Device Cache
  const scopeId = profileId || chart.chartId;
  const [chapters, setChapters] = useState<Record<string, ChapterReadingRecord>>(() =>
    Object.fromEntries(
      TWELVE_REPORT_CHAPTERS.map((spec) => [
        spec.id,
        { sectionId: spec.id, state: 'idle' as ChapterState, markdown: '' },
      ]),
    ),
  );
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const batchAbortRef = useRef<AbortController | null>(null);
  const pauseRequestedRef = useRef(false);

  const hydrateFromCache = useCallback(async () => {
    const entries = await Promise.all(
      TWELVE_REPORT_CHAPTERS.map(async (spec) => {
        const key = buildAiCacheKey({
          scopeId,
          module: 'report_chapter',
          subKey: spec.id,
          targetYear: chart.annualLayer.targetYear,
        });
        const cached = await getCachedAiReading(key);
        if (cached && cached.content.trim().length > 80) {
          return [
            spec.id,
            {
              sectionId: spec.id,
              state: 'done' as ChapterState,
              markdown: cached.content,
              fromCache: true,
            },
          ] as const;
        }
        return [spec.id, { sectionId: spec.id, state: 'idle' as ChapterState, markdown: '' }] as const;
      }),
    );
    setChapters(Object.fromEntries(entries));
  }, [scopeId, chart.annualLayer.targetYear]);

  useEffect(() => {
    void hydrateFromCache();
    const unsub = subscribeDeviceCache((kind) => {
      if (kind === 'readings' || kind === 'all') void hydrateFromCache();
    });
    return () => {
      unsub();
      batchAbortRef.current?.abort();
    };
  }, [hydrateFromCache]);

  const orderedChapters = useMemo(
    () =>
      TWELVE_REPORT_CHAPTERS.map((spec) => ({
        spec,
        rec: chapters[spec.id] ?? { sectionId: spec.id, state: 'idle' as ChapterState, markdown: '' },
      })),
    [chapters],
  );

  const completedChapters = useMemo(
    () => orderedChapters.filter(({ rec }) => rec.state === 'done' && rec.markdown.trim().length > 80),
    [orderedChapters],
  );

  const nextChapterSpec = useMemo(() => {
    const found = orderedChapters.find(
      ({ rec }) => rec.state !== 'done' || rec.markdown.trim().length <= 80,
    );
    return found?.spec ?? null;
  }, [orderedChapters]);

  // Compact running summary of completed chapters so each next chapter connects logically!
  const summarySoFar = useMemo(() => {
    if (completedChapters.length === 0) return '';
    return completedChapters
      .slice(-3)
      .map(({ spec, rec }) => {
        const firstPara = rec.markdown
          .split('\n')
          .find((l) => l.trim().length > 35 && !l.trim().startsWith('#'))
          ?.trim()
          .slice(0, 120);
        return `${spec.title}: ${firstPara || 'Đã hoàn tất'}`;
      })
      .join(' | ');
  }, [completedChapters]);

  const buildChapterInput = useCallback(
    (spec: ReportChapterSpec, runningSummary: string) => {
      const priorBlock = runningSummary
        ? `\n\nMẠCH TÓM TẮT CÁC CHƯƠNG TRƯỚC: ${runningSummary}`
        : '';

      if (spec.palaceKey === 'menh') {
        return {
          contextMarkdown: `${buildMenhPalaceContext(chart)}${priorBlock}`,
          userRequest: `${spec.instruction}\nTrình bày đầy đủ 4 lớp dễ hiểu cho ${spec.title}.`,
        };
      }
      if (spec.palaceKey) {
        return {
          contextMarkdown: `${buildPalaceDeepContext(chart, spec.palaceKey)}${priorBlock}`,
          userRequest: `${spec.instruction}\nTrình bày đầy đủ 4 lớp dễ hiểu cho ${spec.title}.`,
        };
      }
      return {
        contextMarkdown: `${buildReportChapterContext(chart, spec.title, spec.subtitle, spec.focusPalaces)}${priorBlock}`,
        userRequest: `${spec.instruction}\nTrình bày đầy đủ 4 lớp dễ hiểu cho ${spec.title}.`,
      };
    },
    [chart],
  );

  const generateSingleChapter = useCallback(
    async (
      sectionId: string,
      opts?: { signal?: AbortSignal; forceRefresh?: boolean; runningSummary?: string },
    ): Promise<string | null> => {
      const spec = TWELVE_REPORT_CHAPTERS.find((s) => s.id === sectionId);
      if (!spec) return null;

      zenAudioManager.playSfx('click');
      const startedAt = performance.now();
      setChapters((prev) => ({
        ...prev,
        [sectionId]: {
          sectionId,
          state: 'streaming',
          markdown: '',
          errorMessage: undefined,
          fromCache: false,
        },
      }));

      try {
        const promptInput = buildChapterInput(spec, opts?.runningSummary ?? summarySoFar);
        const result = await runUnifiedAiInterpretation({
          mode: 'report_chapter',
          scopeId,
          subKey: spec.id,
          title: spec.title,
          profileId,
          chartId: chart.chartId,
          chart,
          palaceKey: spec.palaceKey,
          targetYear: chart.annualLayer.targetYear,
          contextMarkdown: promptInput.contextMarkdown,
          userRequest: promptInput.userRequest,
          maxTokens: 4096,
          forceRefresh: opts?.forceRefresh,
          signal: opts?.signal,
          onDelta: (cleanMarkdown) => {
            setChapters((prev) => ({
              ...prev,
              [sectionId]: {
                ...prev[sectionId],
                sectionId,
                state: 'streaming',
                markdown: cleanMarkdown,
              },
            }));
          },
        });

        const durationMs = Math.round(performance.now() - startedAt);
        setChapters((prev) => ({
          ...prev,
          [sectionId]: {
            sectionId,
            state: 'done',
            markdown: result.content,
            durationMs,
            fromCache: result.fromCache,
          },
        }));
        zenAudioManager.playSfx('complete');
        return result.content;
      } catch (err) {
        if (opts?.signal?.aborted) {
          setChapters((prev) => ({
            ...prev,
            [sectionId]: {
              ...prev[sectionId],
              state: prev[sectionId]?.markdown ? 'done' : 'idle',
            },
          }));
          return null;
        }
        setChapters((prev) => ({
          ...prev,
          [sectionId]: {
            ...prev[sectionId],
            sectionId,
            state: 'error',
            errorMessage:
              err instanceof Error ? err.message : 'Chương này tạm gián đoạn. Vui lòng bấm Thử lại.',
          },
        }));
        return null;
      }
    },
    [buildChapterInput, summarySoFar, scopeId, profileId, chart],
  );

  /**
   * "Tiếp tục luận giải" State Machine Step:
   * Strictly loads exact `nextChapterSpec` + `summarySoFar` and generates that chapter cleanly.
   */
  const handleContinueNextChapter = async () => {
    if (!nextChapterSpec || isBatchRunning) return;
    const ctrl = new AbortController();
    batchAbortRef.current = ctrl;
    setIsBatchRunning(true);
    try {
      await generateSingleChapter(nextChapterSpec.id, {
        signal: ctrl.signal,
        forceRefresh: true,
        runningSummary: summarySoFar,
      });
      const el = document.getElementById(`chapter-card-${nextChapterSpec.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } finally {
      setIsBatchRunning(false);
      batchAbortRef.current = null;
    }
  };

  /** Runs all remaining chapters sequentially with live summary chaining. */
  const handleRunAllRemaining = async () => {
    if (isBatchRunning) return;
    pauseRequestedRef.current = false;
    const ctrl = new AbortController();
    batchAbortRef.current = ctrl;
    setIsBatchRunning(true);
    let rollingSummary = summarySoFar;
    try {
      for (const spec of TWELVE_REPORT_CHAPTERS) {
        if (pauseRequestedRef.current || ctrl.signal.aborted) break;
        const current = chapters[spec.id];
        if (current && current.state === 'done' && current.markdown.trim().length > 80) {
          continue;
        }
        const generated = await generateSingleChapter(spec.id, {
          signal: ctrl.signal,
          forceRefresh: true,
          runningSummary: rollingSummary,
        });
        if (generated) {
          const snippet = generated.replace(/[#*>\n]+/g, ' ').trim().slice(0, 110);
          rollingSummary = `${rollingSummary ? `${rollingSummary} | ` : ''}${spec.title}: ${snippet}`.slice(-420);
        }
      }
    } finally {
      setIsBatchRunning(false);
      batchAbortRef.current = null;
    }
  };

  const pauseBatch = () => {
    pauseRequestedRef.current = true;
    batchAbortRef.current?.abort();
    setIsBatchRunning(false);
  };

  const handleCopyChapter = async (id: string, md: string) => {
    try {
      await navigator.clipboard.writeText(md);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const completedAiTexts = useMemo(
    () => completedChapters.map(({ rec }) => rec.markdown),
    [completedChapters],
  );
  const audit = useMemo(
    () => runConsistencyValidation(chart, report, completedAiTexts),
    [chart, report, completedAiTexts],
  );
  const progressPct = Math.round((completedChapters.length / TWELVE_REPORT_CHAPTERS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Consistency Validation Audit Header */}
      <div
        className={cn(
          'oriental-card flex flex-wrap items-center justify-between gap-3 p-4',
          audit.passed ? 'border-gold/50' : 'border-cinnabar/50',
        )}
      >
        <div className="flex items-start gap-3">
          {audit.passed ? (
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-gold" />
          ) : (
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-cinnabar-text" />
          )}
          <div>
            <div className="text-sm font-bold text-foreground">
              Kiểm Định Tính Nhất Quán Lá Số:{' '}
              {audit.passed
                ? `Đạt ${audit.totalChecks}/${audit.totalChecks} tiêu chí`
                : `Cảnh báo ${audit.failedChecks}/${audit.totalChecks} tiêu chí`}
            </div>
            <p className="m-0 text-xs text-muted-foreground">
              Năm luận giải: <strong>{report.targetYear}</strong> · Trường phái:{' '}
              <strong>{chart.ruleProfile.name}</strong>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {audit.checks.slice(0, 4).map((c) => (
            <Badge key={c.checkId} variant={c.passed ? 'outline' : 'destructive'} className="text-[0.68rem]">
              {c.passed ? '✓' : '✕'} {c.checkId}
            </Badge>
          ))}
        </div>
      </div>

      {/* Report Part Navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card-soft/60 p-1.5">
        {(
          [
            {
              id: 'orchestrator',
              label: `Báo Cáo 12 Cung · 12 Chương (${completedChapters.length}/12)`,
            },
            { id: 'part1', label: 'I. Tổng Quan' },
            { id: 'part2', label: 'II. Bắt Mạch (10 chiều)' },
            { id: 'part3', label: 'III. Cấu Trúc 12 Cung & Thân' },
            { id: 'part4_axes', label: 'IVa. Trục Liên Cung' },
            { id: 'part4_chapters', label: 'IVb. Đọc Theo 4 Tầng' },
            { id: 'part5_6', label: 'V–VI. Cách Cục & Tổng Kết' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 12-CHAPTER STATE MACHINE ORCHESTRATOR */}
      {activeTab === 'orchestrator' && (
        <div className="space-y-4">
          <div className="oriental-card-gold space-y-3.5 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-foreground sm:text-base">
                  Tiến Trình Luận Giải 12 Cung · 12 Chương ({completedChapters.length}/12 hoàn tất · {progressPct}%)
                </div>
                <p className="mt-0.5 mb-0 text-xs text-muted-foreground">
                  {nextChapterSpec
                    ? `Chương kế tiếp: ${nextChapterSpec.title}. Bấm "Tiếp tục luận giải" để sinh đúng chương tiếp nối mạch trước, hoặc chọn bất kỳ cung nào bên dưới.`
                    : 'Đã hoàn tất trọn bộ 12 chương và tự động đồng bộ vào bộ nhớ IndexedDB của thiết bị.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {!isBatchRunning ? (
                  <>
                    {nextChapterSpec && (
                      <Button
                        size="sm"
                        onClick={() => void handleContinueNextChapter()}
                        className="min-h-[42px] text-xs font-semibold"
                      >
                        <ArrowRight className="mr-1.5 size-3.5" />
                        Tiếp tục luận giải (Chương {nextChapterSpec.index}/12)
                      </Button>
                    )}
                    {nextChapterSpec && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleRunAllRemaining()}
                        className="min-h-[42px] text-xs"
                      >
                        <Play className="mr-1.5 size-3.5" />
                        Luận giải trọn bộ còn lại
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="outline" onClick={pauseBatch} className="min-h-[42px] text-xs">
                      <Pause className="mr-1.5 size-3.5" />
                      Tạm dừng
                    </Button>
                    <Button size="sm" variant="destructive" onClick={pauseBatch} className="min-h-[42px] text-xs">
                      <Square className="mr-1.5 size-3.5" />
                      Dừng
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Progress Bar + Quick Chapter Jump Chips */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {orderedChapters.map(({ spec, rec }) => {
                const isDone = rec.state === 'done' && rec.markdown.trim().length > 80;
                const isNext = nextChapterSpec?.id === spec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`chapter-card-${spec.id}`);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                      isDone
                        ? 'border-gold bg-accent text-gold-soft'
                        : isNext
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-muted-foreground hover:border-gold',
                    )}
                  >
                    {isDone ? '✓ ' : `${spec.index}. `}
                    {spec.title.replace(/^Chương \d+ · Cung /, '').split(' & ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {orderedChapters.map(({ spec, rec }) => (
              <div
                id={`chapter-card-${spec.id}`}
                key={spec.id}
                className="oriental-card space-y-2.5 p-4 text-xs sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {rec.state === 'done' ? (
                      <CheckCircle2 className="size-4 text-gold" />
                    ) : rec.state === 'streaming' ? (
                      <Loader2 className="size-4 animate-spin text-primary" />
                    ) : rec.state === 'error' ? (
                      <AlertTriangle className="size-4 text-destructive" />
                    ) : (
                      <ScrollText className="size-4 text-gold-soft" aria-hidden="true" />
                    )}
                    <strong className="font-heading text-sm text-foreground">{spec.title}</strong>
                    {rec.state === 'done' && (
                      <Badge variant="outline" className="border-gold/50 text-gold-soft">
                        {rec.fromCache ? 'Đã lưu trên thiết bị' : 'Hoàn tất'}
                      </Badge>
                    )}
                    {rec.state === 'streaming' && (
                      <Badge variant="outline" className="border-primary/40 text-primary">
                        Đang luận giải...
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {rec.markdown && rec.state === 'done' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleCopyChapter(spec.id, rec.markdown)}
                        className="min-h-[36px] text-xs"
                      >
                        {copiedId === spec.id ? (
                          <Check className="mr-1 size-3.5 text-gold" />
                        ) : (
                          <Copy className="mr-1 size-3.5" />
                        )}
                        {copiedId === spec.id ? 'Đã chép' : 'Sao chép'}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={rec.state === 'error' ? 'destructive' : rec.markdown ? 'outline' : 'default'}
                      disabled={isBatchRunning || rec.state === 'streaming'}
                      onClick={() =>
                        void generateSingleChapter(spec.id, { forceRefresh: Boolean(rec.markdown) })
                      }
                      className="min-h-[36px] text-xs"
                    >
                      <RotateCcw className="mr-1.5 size-3.5" />
                      {rec.state === 'error'
                        ? 'Thử lại'
                        : rec.markdown
                          ? 'Luận giải lại'
                          : 'Luận giải chương này'}
                    </Button>
                  </div>
                </div>
                <p className="m-0 text-[11px] text-muted-foreground">{spec.subtitle}</p>
                {rec.errorMessage && (
                  <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-2.5 text-destructive">
                    {rec.errorMessage}
                  </div>
                )}
                {rec.markdown && (
                  <div className="rounded-xl border border-border bg-card-soft/40 p-4">
                    <MarkdownRenderer content={rec.markdown} streaming={rec.state === 'streaming'} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PART I: OVERVIEW */}
      {activeTab === 'part1' && (
        <div className="oriental-card space-y-4 p-6">
          <h3 className="m-0 font-heading text-xl font-bold text-foreground">
            PHẦN I — TỔNG QUAN CẤU TRÚC LÁ SỐ
          </h3>
          <p className="m-0 text-sm font-medium text-foreground">{report.part1Overview.coreIdentity}</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card-soft/50 p-4 text-xs leading-relaxed">
              <div className="mb-1 font-bold text-primary uppercase">Mệnh – Cục & Mệnh – Thân</div>
              <p className="m-0 text-foreground">{report.part1Overview.menhCucSummary}</p>
              <p className="mt-2 mb-0 text-muted-foreground">{report.part1Overview.menhThanSummary}</p>
            </div>
            <div className="rounded-xl border border-border bg-card-soft/50 p-4 text-xs leading-relaxed">
              <div className="mb-1 font-bold text-gold-soft uppercase">Đại Hạn & Vận Năm Đang Xét</div>
              <p className="m-0 text-foreground">{report.part1Overview.activeMajorPeriodSummary}</p>
              <p className="mt-2 mb-0 text-muted-foreground">
                Chính tinh chủ đạo tại Mệnh: <strong>{report.part1Overview.dominantStars.join(', ')}</strong>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-gold/40 bg-accent/60 p-4 text-xs">
              <div className="mb-1.5 font-bold text-gold-soft">Điểm Tựa Nổi Bật</div>
              <ul className="m-0 list-disc space-y-1 pl-4 text-foreground">
                {report.part1Overview.anchors.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-cinnabar/35 bg-cinnabar-soft/45 p-4 text-xs">
              <div className="mb-1.5 font-bold text-cinnabar-text">Điểm Cần Lưu Tâm</div>
              <ul className="m-0 list-disc space-y-1 pl-4 text-foreground">
                {report.part1Overview.watchouts.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* PART II: HUMAN PROFILE */}
      {activeTab === 'part2' && (
        <div className="oriental-card space-y-4 p-6">
          <div>
            <h3 className="m-0 font-heading text-xl font-bold text-foreground">
              PHẦN II — BẮT MẠCH CON NGƯỜI (10 CHIỀU CẤU TRÚC)
            </h3>
            <p className="mt-1 mb-0 text-xs text-muted-foreground">
              Mọi nhận định đều căn cứ từ vị trí cung & sao thực tế trên lá số của bạn.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {report.part2HumanProfile.map((dim) => (
              <div key={dim.index} className="rounded-xl border border-border bg-card-soft/40 p-4 text-xs">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-heading text-sm font-bold text-foreground">
                    {dim.index}. {dim.title}
                  </span>
                  <Badge variant="outline" className="text-[0.65rem]">
                    {dim.evidencePalaces.join(' · ')}
                  </Badge>
                </div>
                <p className="m-0 leading-relaxed text-muted-foreground">{dim.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PART III: FULL 12 PALACES + CUNG THÂN */}
      {activeTab === 'part3' && (
        <div className="space-y-4">
          <div className="oriental-card-gold space-y-2 p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                Phân Tích Riêng — Cung Thân (Cư {report.part3ThanPalace.thanPalaceName} · {report.part3ThanPalace.branch})
              </h3>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onJumpToPalace(report.part3ThanPalace.thanPalaceKey)}
                className="text-xs"
              >
                Xem trên lá số
              </Button>
            </div>
            <p className="m-0 text-foreground">{report.part3ThanPalace.menhThanRelation}</p>
            <p className="m-0 text-muted-foreground">{report.part3ThanPalace.developmentalFocus}</p>
            <p className="m-0 text-muted-foreground">{report.part3ThanPalace.starsSummary}</p>
          </div>

          <div className="space-y-2.5">
            {report.part3TwelvePalaces.map((p) => {
              const isOpen = Boolean(expandedPalaces[p.palaceKey]);
              return (
                <div key={p.palaceKey} className="oriental-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPalaces((prev) => ({ ...prev, [p.palaceKey]: !prev[p.palaceKey] }))
                    }
                    className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-card-soft/50"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-base font-bold text-foreground">
                        Cung {p.palaceName} ({p.stem} {p.branch})
                      </span>
                      <Badge variant="outline" className="text-[0.68rem]">
                        {p.statusLabel}
                      </Badge>
                    </div>
                    {isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-border p-5 text-xs leading-relaxed">
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onJumpToPalace(p.palaceKey)}
                          className="text-xs"
                        >
                          Mở cung {p.palaceName} trên lá số 4×4
                        </Button>
                      </div>
                      <div><strong>A. Tổng quan cung:</strong> {p.sections.A_overview}</div>
                      <div>
                        <strong>B. Phân tích sao tọa thủ:</strong>
                        <ul className="mt-1 mb-0 list-disc space-y-1 pl-5 text-muted-foreground">
                          {p.sections.B_residentStars.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      </div>
                      <div><strong>C. Tổ hợp sao:</strong> {p.sections.C_starCombinations}</div>
                      <div><strong>E. Đối cung Xung chiếu:</strong> {p.sections.E_oppositeAnalysis}</div>
                      <div><strong>I. Tổng hợp logic:</strong> {p.sections.I_logicalSynthesis}</div>
                      <div><strong>K. Diễn giải đời thực:</strong> {p.sections.K_realLifeInterpretation}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART IVa: AXES */}
      {activeTab === 'part4_axes' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {report.part4Axes.map((axis) => (
            <div key={axis.axisId} className="oriental-card space-y-2.5 p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h4 className="m-0 font-heading text-sm font-bold text-foreground">{axis.title}</h4>
                <Badge variant={axis.relationCategory === 'tam_phuong_tu_chinh' ? 'default' : 'outline'}>
                  {axis.relationCategory === 'tam_phuong_tu_chinh' ? 'Tam phương tứ chính' : 'Trục chủ đề'}
                </Badge>
              </div>
              <p className="m-0 italic text-muted-foreground">{axis.relationNote}</p>
              <ul className="m-0 list-disc space-y-1 pl-4 text-foreground">
                {axis.perPalacePoints.map((pt) => (
                  <li key={pt.palaceName}>{pt.summary}</li>
                ))}
              </ul>
              <p className="m-0 rounded-lg bg-card-soft/60 p-2.5 text-foreground">
                {axis.interPalaceSynthesis}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* PART IVb: 4-TIER CHAPTERS */}
      {activeTab === 'part4_chapters' && (
        <div className="space-y-4">
          <div className="oriental-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Layers className="size-4 text-primary" />
              Chế độ hiển thị 4 tầng (Tầng 1 Đời thực luôn mở):
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTierVisibility((v) => ({ ...v, tier2: !v.tier2 }))}
                className={cn(
                  'rounded-lg border px-3 py-1.5 font-semibold',
                  tierVisibility.tier2 ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground',
                )}
              >
                Tầng 2 — Chuyên môn
              </button>
              <button
                type="button"
                onClick={() => setTierVisibility((v) => ({ ...v, tier3: !v.tier3 }))}
                className={cn(
                  'rounded-lg border px-3 py-1.5 font-semibold',
                  tierVisibility.tier3 ? 'border-gold bg-accent text-foreground' : 'border-border text-muted-foreground',
                )}
              >
                Tầng 3 — Liên cung
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {report.part4Chapters.map((ch) => (
              <article key={ch.chapterId} className="oriental-card space-y-3 p-5 text-xs leading-relaxed">
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">{ch.title}</h3>
                <div className="space-y-1.5 rounded-xl border border-border bg-card-soft/40 p-4">
                  <div className="font-bold text-primary uppercase">Tầng 1 — Luận Giải Đời Thực</div>
                  <p className="m-0 text-foreground">{ch.tier1Practical.overview}</p>
                  <p className="m-0 text-muted-foreground">{ch.tier1Practical.realLifeMeaning}</p>
                </div>
                {tierVisibility.tier2 && (
                  <div className="space-y-1.5 rounded-xl border border-border-gold bg-card p-4">
                    <div className="font-bold text-gold-soft uppercase">Tầng 2 — Luận Giải Chuyên Môn</div>
                    <div><strong>Sao & Tổ hợp:</strong> {ch.tier2Technical.starsAndCombinations}</div>
                    <div><strong>Cách cục & Tứ Hóa:</strong> {ch.tier2Technical.patternsAndTransformations}</div>
                  </div>
                )}
                {tierVisibility.tier3 && (
                  <div className="space-y-1.5 rounded-xl border border-gold/40 bg-accent/45 p-4">
                    <div className="font-bold text-gold-soft uppercase">Tầng 3 — Cơ Chế Liên Cung</div>
                    <div><strong>Cơ chế tổng hợp:</strong> {ch.tier3InterPalace.crossPalaceLogic}</div>
                    <div><strong>Tam hợp:</strong> {ch.tier3InterPalace.trineMechanism}</div>
                    <div><strong>Xung chiếu:</strong> {ch.tier3InterPalace.oppositeMechanism}</div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* PART V & VI */}
      {activeTab === 'part5_6' && (
        <div className="space-y-4">
          <div className="oriental-card space-y-3 p-6 text-xs">
            <h3 className="m-0 font-heading text-lg font-bold text-foreground">
              PHẦN V — CÁCH CỤC CHUYÊN SÂU
            </h3>
            {chart.patterns.length === 0 ? (
              <p className="m-0 text-muted-foreground">Lá số thiên về phối hợp đa cung & Tứ Hóa thay vì một cách cục đơn lẻ.</p>
            ) : (
              chart.patterns.map((pat) => (
                <div key={pat.patternId} className="space-y-1 rounded-xl border border-border bg-card-soft/40 p-3.5">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-foreground">{pat.name}</strong>
                    <Badge variant={pat.status === 'qualified' ? 'default' : 'outline'}>{pat.statusLabel}</Badge>
                  </div>
                  <p className="m-0 text-muted-foreground">{pat.summary}</p>
                </div>
              ))
            )}
          </div>

          <div className="oriental-card space-y-3 p-6 text-xs">
            <h3 className="m-0 font-heading text-lg font-bold text-foreground">PHẦN VI — TỔNG KẾT</h3>
            <div>
              <strong>Chủ đề nổi bật:</strong>
              <ul className="mt-1 mb-0 list-disc pl-5">
                {report.part6Summary.keyThemes.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
            <div>
              <strong>Ưu tiên thực tế để tự cân nhắc:</strong>
              <ul className="mt-1 mb-0 list-disc pl-5 text-foreground">
                {report.part6Summary.practicalPriorities.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
