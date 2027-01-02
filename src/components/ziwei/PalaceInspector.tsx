import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  GitBranch,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { RoyalCornerFiligree } from '@/components/ui/RoyalWatermarks';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import {
  RISK_CATEGORY_LABELS_VI,
  RISK_LEVEL_LABELS_VI,
  STAR_REGISTRY_BY_NAME,
  buildSinglePalaceReport,
  buildTargetedZiWeiQaContext,
  computeFoundationProfile,
  computePalaceConnections,
  computeTuanTrietAnalysis,
  computeZiWeiDeepAnalytics,
  evaluatePalaceSevereRisk,
  evaluatePalaceStarInteractions,
  extractCleanRawQuestion,
  extractPalaceSubgraph,
  getContextualStarMeaning,
  scoreOverallChart,
  type PalaceKey,
  type PlacedStar,
  type QaConversationTurn,
  type QaQuestionType,
  type QaTimeHorizonKind,
  type QaTopic,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { runUnifiedAiInterpretation } from '@/lib/ai/unifiedAiClient';
import type { UnifiedAiModuleMode } from '@/lib/ai/modulePrompts';
import {
  buildChartOverviewContext,
  buildMenhPalaceContext,
  buildPalaceDeepContext,
  buildStarFocusContext,
} from '@/lib/ai/ziweiContextBuilder';
import {
  buildAiCacheKey,
  getCachedAiReading,
  subscribeDeviceCache,
} from '@/lib/storage/deviceCache';
import { localRagEngine } from '@/lib/rag-local/localRagEngine';
import type { RagCitation } from '@/types/rag';
import { cn } from '@/lib/utils';

const STAR_RING_LABEL_VI: Record<string, string> = {
  vong_tu_vi: 'Vòng Tử Vi (Chính tinh)',
  vong_thien_phu: 'Vòng Thiên Phủ (Chính tinh)',
  vong_thai_tue: 'Vòng Thái Tuế',
  vong_bac_si: 'Vòng Bác Sĩ',
  vong_loc_ton: 'Vòng Lộc Tồn',
  vong_trang_sinh: 'Vòng Tràng Sinh',
  theo_can_nam: 'An theo Thiên Can năm sinh',
  theo_chi_nam: 'An theo Địa Chi năm sinh',
  theo_thang: 'An theo Tháng sinh âm lịch',
  theo_ngay: 'An theo Ngày sinh âm lịch',
  theo_gio: 'An theo Giờ sinh',
  co_dinh: 'An cố định trên địa bàn',
  none: 'Phụ tinh chuyên biệt',
};

interface PalaceInspectorProps {
  chart: ZiWeiChart;
  profileId?: string;
  selectedPalaceKey: PalaceKey;
  selectedStar?: PlacedStar | null;
  onSelectPalace: (key: PalaceKey) => void;
  onSelectStar?: (star: PlacedStar | null) => void;
  focusChatSignal?: number;
  onCloseDrawer?: () => void;
}

type InspectorTab = 'palace' | 'star' | 'patterns' | 'sources' | 'ai';

interface ActiveAiViewSpec {
  mode: UnifiedAiModuleMode;
  subKey: string;
  scopeTitle: string;
}

const PalaceInspectorInner: React.FC<PalaceInspectorProps> = ({
  chart,
  profileId,
  selectedPalaceKey,
  selectedStar,
  onSelectPalace,
  onSelectStar,
  focusChatSignal,
  onCloseDrawer,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('palace');
  const [lastAutoStarId, setLastAutoStarId] = useState<string | null>(null);
  const [lastSyncedPalaceKey, setLastSyncedPalaceKey] = useState<PalaceKey>(selectedPalaceKey);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Explicitly separates active AI mode so Tổng quan lá số NEVER mixes with Luận cung Mệnh
  const [activeAiSpec, setActiveAiSpec] = useState<ActiveAiViewSpec>({
    mode: 'menh_palace',
    subKey: 'menh',
    scopeTitle: 'Luận Chuyên Sâu Cung Mệnh',
  });
  const [isStreaming, setIsStreaming] = useState(false);
  const [readingDetailMode, setReadingDetailMode] = useState<'unabridged' | 'summary'>('unabridged');
  const [stageLabel, setStageLabel] = useState('');
  const [aiContent, setAiContent] = useState('');
  const [aiError, setAiError] = useState('');
  const [cachedLabel, setCachedLabel] = useState<string | null>(null);
  const [chatQuestion, setChatQuestion] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<QaConversationTurn[]>([]);
  const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);
  const [localCitations, setLocalCitations] = useState<RagCitation[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const defaultFollowUps = useMemo(() => {
    const score = scoreOverallChart(chart);
    const worst = score.palaces.worstPalaces[0];
    const nextYear = Math.min(2100, chart.annualLayer.targetYear + 1);
    return [
      'Cung nào xấu nhất trong lá số của tôi và cách hóa giải?',
      `Sự nghiệp và tài chính năm ${nextYear} của tôi diễn biến ra sao?`,
      `Cung ${worst.palaceName} (${worst.score}/100) cần chú ý gì nhất trong năm ${chart.annualLayer.targetYear}?`,
    ];
  }, [chart]);

  useEffect(() => {
    setChatHistory([]);
    setFollowUpQuestions([]);
  }, [chart.chartId]);

  useEffect(() => {
    if (!focusChatSignal) return;
    setActiveTab('ai');
    requestAnimationFrame(() => {
      const el = document.getElementById('zw-chat') as HTMLTextAreaElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    });
  }, [focusChatSignal]);

  const stepAdjacentPalace = (delta: -1 | 1) => {
    const idx = chart.palaces.findIndex((p) => p.palaceKey === selectedPalaceKey);
    if (idx < 0) return;
    const next = chart.palaces[(idx + delta + chart.palaces.length) % chart.palaces.length];
    if (next) {
      onSelectPalace(next.palaceKey);
      onSelectStar?.(null);
    }
  };

  if (selectedStar && selectedStar.id !== lastAutoStarId) {
    setLastAutoStarId(selectedStar.id);
    if (activeTab !== 'star') {
      setActiveTab('star');
    }
  }

  const subgraph = useMemo(
    () => extractPalaceSubgraph(chart, selectedPalaceKey),
    [chart, selectedPalaceKey],
  );
  const palaceReport = useMemo(
    () => buildSinglePalaceReport(chart, selectedPalaceKey),
    [chart, selectedPalaceKey],
  );
  const palaceRisk = useMemo(
    () => evaluatePalaceSevereRisk(chart, selectedPalaceKey),
    [chart, selectedPalaceKey],
  );
  const starInteractions = useMemo(
    () => evaluatePalaceStarInteractions(chart, selectedPalaceKey),
    [chart, selectedPalaceKey],
  );
  const deepAnalytics = useMemo(
    () => chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart),
    [chart],
  );
  const foundationProfile = useMemo(() => computeFoundationProfile(chart), [chart]);
  const tuanTrietAnalysis = useMemo(() => computeTuanTrietAnalysis(chart), [chart]);
  const palaceConnections = useMemo(() => computePalaceConnections(chart), [chart]);
  const palaceCtx = deepAnalytics.palaceContext[selectedPalaceKey];
  const elemDyn = deepAnalytics.palaceElementDynamics[selectedPalaceKey];
  const palaceTT = tuanTrietAnalysis.byPalace[selectedPalaceKey];
  const palaceConn = palaceConnections[selectedPalaceKey];
  const isSelectedLaiNhan = foundationProfile.laiNhanPalace.palaceKey === selectedPalaceKey;
  const palaceDoubleStars = useMemo(
    () =>
      deepAnalytics.doubleStarResonances.filter(
        (r) => r.activatedPalaceKey === selectedPalaceKey || r.natalPalaceKey === selectedPalaceKey,
      ),
    [deepAnalytics, selectedPalaceKey],
  );

  // Keep activeAiSpec synchronized whenever user clicks a different palace on the 4×4 chart
  if (selectedPalaceKey !== lastSyncedPalaceKey) {
    setLastSyncedPalaceKey(selectedPalaceKey);
    if (activeAiSpec.mode !== 'chart_overview' && activeAiSpec.mode !== 'star_focus') {
      if (selectedPalaceKey === 'menh') {
        setActiveAiSpec({
          mode: 'menh_palace',
          subKey: 'menh',
          scopeTitle: 'Luận Chuyên Sâu Cung Mệnh',
        });
      } else {
        setActiveAiSpec({
          mode: 'palace_deep',
          subKey: selectedPalaceKey,
          scopeTitle: `Luận Chuyên Sâu Cung ${subgraph.target.palaceName}`,
        });
      }
    }
  }

  // Hydrate cached reading for the currently active scope from IndexedDB
  const activeCacheKey = buildAiCacheKey({
    scopeId: chart.chartId,
    module: activeAiSpec.mode,
    subKey: activeAiSpec.subKey,
    targetYear: chart.annualLayer.targetYear,
  });

  useEffect(() => {
    let alive = true;
    const hydrate = async () => {
      if (isStreaming) return;
      const hit = await getCachedAiReading(activeCacheKey);
      if (!alive) return;
      if (hit?.content) {
        setAiContent(hit.content);
        setCachedLabel(`Đã lưu trên thiết bị · ${new Date(hit.updatedAt).toLocaleString('vi-VN')}`);
        setAiError('');
      } else {
        setAiContent('');
        setCachedLabel(null);
      }
    };
    void hydrate();
    const unsub = subscribeDeviceCache((kind) => {
      if (kind === 'readings' || kind === 'all') void hydrate();
    });
    return () => {
      alive = false;
      unsub();
    };
  }, [activeCacheKey, isStreaming]);

  useEffect(() => {
    let active = true;
    const majorNames = subgraph.target.stars
      .filter((s) => s.category === 'chinh_tinh' || s.category === 'luc_cat' || s.category === 'luc_sat')
      .map((s) => s.name);

    void localRagEngine
      .retrieveForZiWei({
        chart,
        palaceName: subgraph.target.palaceName,
        starNames: selectedStar ? [selectedStar.name, ...majorNames] : majorNames,
        topK: 6,
      })
      .then((cits) => {
        if (active) setLocalCitations(cits);
      })
      .catch(() => {
        if (active) setLocalCitations([]);
      });
    return () => {
      active = false;
    };
  }, [chart, subgraph.target, selectedStar]);

  const stopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setStageLabel('Đã dừng theo yêu cầu.');
  };

  /**
   * Unified live runner strictly routing each button to its dedicated 5-block template & cache key.
   */
  const runAiTask = async (params: {
    mode: UnifiedAiModuleMode;
    subKey: string;
    scopeTitle: string;
    contextMarkdown: string;
    userRequest: string;
    rawQuestion?: string;
    conversationHistory?: QaConversationTurn[];
    palaceKey?: PalaceKey;
    targetYearOverride?: number;
    qaTopic?: QaTopic;
    qaQuestionType?: QaQuestionType;
    qaHorizon?: QaTimeHorizonKind;
    detailModeOverride?: 'unabridged' | 'summary';
    forceRefresh?: boolean;
  }): Promise<string | null> => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const effectiveDetailMode = params.detailModeOverride ?? readingDetailMode;
    setActiveTab('ai');
    setActiveAiSpec({
      mode: params.mode,
      subKey: params.subKey,
      scopeTitle: params.scopeTitle,
    });
    setIsStreaming(true);
    setAiError('');
    setCachedLabel(null);
    if (params.forceRefresh) setAiContent('');
    setStageLabel(`Đang biên soạn luận giải ${params.scopeTitle.toLowerCase()}...`);

    try {
      const res = await runUnifiedAiInterpretation({
        mode: params.mode,
        scopeId: chart.chartId,
        subKey: params.subKey,
        title: `${params.scopeTitle} — ${chart.input.fullName || 'Lá số Tử Vi'}`,
        profileId,
        chartId: chart.chartId,
        chart,
        palaceKey: params.palaceKey,
        rawQuestion: params.rawQuestion,
        conversationHistory: params.conversationHistory,
        qaTopic: params.qaTopic,
        qaQuestionType: params.qaQuestionType,
        qaHorizon: params.qaHorizon,
        targetYear: params.targetYearOverride ?? chart.annualLayer.targetYear,
        contextMarkdown: params.contextMarkdown,
        userRequest: params.userRequest,
        detailMode: effectiveDetailMode,
        maxTokens: effectiveDetailMode === 'summary' ? 2400 : 5600,
        forceRefresh: params.forceRefresh,
        signal: ctrl.signal,
        onDelta: (cleanText) => {
          setAiContent(cleanText);
        },
      });
      setAiContent(res.content);
      setStageLabel(
        res.fromCache
          ? 'Đã khôi phục từ bộ nhớ thiết bị'
          : `Hoàn tất phân tích chuyên sâu (${(res.durationMs / 1000).toFixed(1)}s)`,
      );
      setCachedLabel(
        res.fromCache
          ? 'Đọc từ bộ nhớ đệm trên thiết bị'
          : 'Đã tự động lưu vào lịch sử thiết bị',
      );
      return res.content;
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setAiError('Hệ thống đang tạm bận, vui lòng thử lại sau giây lát.');
        setStageLabel('');
      }
      return null;
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const triggerChartOverview = (forceRefresh = false) =>
    void runAiTask({
      mode: 'chart_overview',
      subKey: 'full_chart_overview',
      scopeTitle: 'Tổng Quan & Nền Tảng Toàn Lá Số',
      contextMarkdown: buildChartOverviewContext(chart),
      userRequest:
        'Hãy viết bài Tổng Quan & Nền Tảng Toàn Lá Số theo đúng 8 mục cố định: (1) Khung Nền Bản Mệnh (Âm Dương, Mệnh–Cục, Mệnh trên Đất); (2) Chủ Mệnh, Chủ Thân & Cung An Thân; (3) Lai Nhân Cung & Gốc Nghiệp Duyên Tứ Hóa; (4) Cân Lượng Viên Thiên Cang; (5) Bức Tranh Tuần – Triệt Toàn Bàn; (6) Tổng Hợp Kết Hợp 12 Cung, Tam Phương Tứ Chính & Bản Đồ Phi Tinh; (7) Luận Giải Quá Khứ – Hiện Tại – Vị Lai; (8) Định Hướng Tổng Thể & Chiến Lược Ứng Xử.',
      forceRefresh,
    });

  const triggerMenhPalace = (forceRefresh = false) =>
    void runAiTask({
      mode: 'menh_palace',
      subKey: 'menh',
      palaceKey: 'menh',
      scopeTitle: 'Luận Chuyên Sâu Cung Mệnh',
      contextMarkdown: buildMenhPalaceContext(chart),
      userRequest:
        'Hãy luận giải chuyên sâu riêng Cung Mệnh theo đúng 6 bước chuẩn: (1) Tóm tắt nhanh & Định vị Đất của Cung Mệnh; (2) Giải mã chi tiết từng sao bản cung; (3) Phân tích Tuần – Triệt tại cung; (4) Kết hợp Tam Phương Tứ Chính, Giáp Cung, Nhị Hợp & Đại Cách Cục; (5) Mạch Phi Tinh Tứ Hóa & Chồng Cung Quá Khứ – Hiện Tại – Vị Lai; (6) Cách ứng xử, Chế hóa & Hành động Thực tế.',
      forceRefresh,
    });

  const triggerSelectedPalace = (forceRefresh = false) => {
    if (selectedPalaceKey === 'menh') {
      return triggerMenhPalace(forceRefresh);
    }
    const extraPhuThe =
      selectedPalaceKey === 'phu_the'
        ? ' Riêng mục 2 bắt buộc tách rõ (a) Hình tượng, tính cách, nghề nghiệp & nền tảng người phối ngẫu và (b) Cơ duyên gặp gỡ & Diễn biến đời sống hôn nhân.'
        : '';
    return void runAiTask({
      mode: 'palace_deep',
      subKey: selectedPalaceKey,
      palaceKey: selectedPalaceKey,
      scopeTitle: `Luận Cung ${subgraph.target.palaceName}`,
      contextMarkdown: buildPalaceDeepContext(chart, selectedPalaceKey),
      userRequest: `Hãy luận giải chuyên sâu cung ${subgraph.target.palaceName} theo đúng 6 bước chuẩn: (1) Tóm tắt nhanh & Định vị Đất cung (Bản Mệnh trên Đất & Đất Vòng Trường Sinh tại đúng cung này); (2) Giải mã chi tiết từng sao bản cung; (3) Phân tích Tuần – Triệt tại cung; (4) Kết hợp Tam Phương Tứ Chính, Giáp Cung, Nhị Hợp & Đại Cách Cục; (5) Mạch Phi Tinh Tứ Hóa & Chồng Cung Quá Khứ – Hiện Tại – Vị Lai; (6) Cách ứng xử, Chế hóa & Hành động Thực tế.${extraPhuThe}`,
      forceRefresh,
    });
  };

  const triggerStarFocus = (star: PlacedStar, forceRefresh = false) =>
    void runAiTask({
      mode: 'star_focus',
      subKey: `${selectedPalaceKey}_${star.registryId || star.id}`,
      scopeTitle: `Giải Mã Sao ${star.name} tại Cung ${subgraph.target.palaceName}`,
      contextMarkdown: buildStarFocusContext(chart, selectedPalaceKey, star),
      userRequest: `Hãy giải thích ngọn ngành ý nghĩa sao ${star.name} (${star.brightness || 'Bình hòa'}) khi đóng tại cung ${subgraph.target.palaceName}, cơ chế tương tác với các sao đi cùng và biểu hiện đời thực dễ hiểu.`,
      forceRefresh,
    });

  const triggerExpertQuestion = (q: string, forceRefresh = true) => {
    const cleanQuestion = extractCleanRawQuestion(q);
    if (!cleanQuestion) return;
    setLastQuestion(cleanQuestion);

    const historySnapshot = chatHistory.slice(-6);
    const qaBundle = buildTargetedZiWeiQaContext(
      chart,
      cleanQuestion,
      selectedPalaceKey,
      undefined,
      historySnapshot,
    );
    const routedPalace =
      chart.palaces.find((p) => p.palaceKey === qaBundle.route.primaryPalaceKey) ?? subgraph.target;

    setFollowUpQuestions(qaBundle.followUpQuestions);

    void runAiTask({
      mode: 'expert_chat',
      subKey: `chat_${qaBundle.route.primaryPalaceKey}_${qaBundle.route.horizon.primaryTargetYear}_${cleanQuestion.slice(0, 32)}`,
      scopeTitle: `Cố Vấn Tử Vi · ${routedPalace.palaceName}`,
      palaceKey: qaBundle.route.primaryPalaceKey,
      targetYearOverride: qaBundle.route.horizon.primaryTargetYear,
      rawQuestion: cleanQuestion,
      conversationHistory: historySnapshot,
      qaTopic: qaBundle.route.topic,
      qaQuestionType: qaBundle.route.questionType,
      qaHorizon: qaBundle.route.horizon.kind,
      contextMarkdown: qaBundle.contextMarkdown,
      // Strictly send ONLY rawQuestion — zero system prompt wrappers!
      userRequest: cleanQuestion,
      forceRefresh,
    }).then((answerText) => {
      if (!answerText) return;
      const userTurn: QaConversationTurn = {
        role: 'user',
        text: cleanQuestion,
        resolvedYear: qaBundle.route.horizon.primaryTargetYear,
        resolvedTopic: qaBundle.route.topic,
        resolvedPalaceKey: qaBundle.route.primaryPalaceKey,
      };
      const assistantTurn: QaConversationTurn = {
        role: 'assistant',
        text: answerText.slice(0, 260),
        resolvedYear: qaBundle.route.horizon.primaryTargetYear,
        resolvedTopic: qaBundle.route.topic,
        resolvedPalaceKey: qaBundle.route.primaryPalaceKey,
      };
      setChatHistory((prev) => [...prev, userTurn, assistantTurn].slice(-6));
    });
  };

  const retryActiveAi = () => {
    if (activeAiSpec.mode === 'chart_overview') return triggerChartOverview(true);
    if (activeAiSpec.mode === 'menh_palace') return triggerMenhPalace(true);
    if (activeAiSpec.mode === 'star_focus' && (selectedStar || subgraph.target.stars[0])) {
      return triggerStarFocus(selectedStar ?? subgraph.target.stars[0], true);
    }
    if (activeAiSpec.mode === 'expert_chat' && lastQuestion) {
      return triggerExpertQuestion(lastQuestion, true);
    }
    return triggerSelectedPalace(true);
  };

  const target = subgraph.target;
  const layered = target.layeredMeta;
  const inspectedStar = selectedStar ?? target.stars[0] ?? null;
  const inspectedStarReg = inspectedStar ? STAR_REGISTRY_BY_NAME.get(inspectedStar.name) : undefined;
  const inspectedStarCtx = inspectedStar
    ? getContextualStarMeaning(
        inspectedStar.registryId || inspectedStar.name,
        target.palaceKey,
        inspectedStar.brightness,
      )
    : null;

  return (
    <aside
      className="oriental-card flex h-full flex-col overflow-hidden"
      onTouchStart={(e) => {
        if (e.touches.length !== 1) return;
        swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const start = swipeStartRef.current;
        swipeStartRef.current = null;
        if (!start || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) >= 60 && Math.abs(dy) < 42) {
          stepAdjacentPalace(dx < 0 ? 1 : -1);
        }
      }}
    >
      {/* Inspector 5-Tab Studio Bar (clean concise labels, zero clipping on PC or Mobile) */}
      <div className="toolbar-scroll-x items-center gap-1 border-b border-border bg-card-soft/60 p-1.5">
        {(
          [
            { id: 'palace', label: `Cung ${target.palaceName}`, count: undefined },
            { id: 'star', label: 'Chi Tiết Sao', count: undefined },
            { id: 'patterns', label: 'Cách Cục', count: chart.patterns.length },
            { id: 'sources', label: 'Cổ Thư', count: localCitations.length },
            { id: 'ai', label: 'Luận Sâu', count: undefined },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:min-h-[34px]',
              activeTab === t.id
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:bg-card hover:text-foreground',
            )}
          >
            <span>{t.label}</span>
            {typeof t.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-[1px] text-[9.5px] font-bold leading-none',
                  activeTab === t.id
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-border/60 text-muted-foreground',
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Đóng khung chi tiết cung"
            className="ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:border-gold"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Mobile & Quick 12-Palace Stepper Strip (44px tap targets) */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-card-soft/35 px-3 py-1.5 text-xs">
        <button
          type="button"
          onClick={() => stepAdjacentPalace(-1)}
          aria-label="Chuyển sang cung trước"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:border-gold sm:min-h-[34px]"
        >
          ← Cung trước
        </button>
        <span className="truncate text-[11px] font-semibold text-gold-soft">
          {target.palaceName} · {layered.palaceStemBranch}
        </span>
        <button
          type="button"
          onClick={() => stepAdjacentPalace(1)}
          aria-label="Chuyển sang cung sau"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:border-gold sm:min-h-[34px]"
        >
          Cung sau →
        </button>
      </div>

      {/* Tab Body */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {/* TAB 1: PALACE STRUCTURED ANALYSIS */}
        {activeTab === 'palace' && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                    Cung {target.palaceName} ({layered.palaceStemBranch})
                  </h3>
                  {isSelectedLaiNhan && (
                    <span
                      title={`${foundationProfile.laiNhanPalace.categoryLabelVi} — ${foundationProfile.laiNhanPalace.lifeOriginThemeVi}`}
                      className="rounded border border-gold bg-gold/25 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-foreground uppercase"
                    >
                      LAI NHÂN CUNG
                    </span>
                  )}
                </div>
                <p className="m-0 text-xs text-muted-foreground">
                  Hành {layered.palaceElement} · {layered.zodiacLabel} · Đại Vận {layered.majorPeriodRange} tuổi · Đất{' '}
                  <strong className="text-foreground">{layered.changShengStage.name}</strong>
                  {target.isThan ? ' · An Thân' : ''}
                  {target.isVoChinhDieu ? ' · Vô Chính Diệu' : ''}
                </p>
                <p className="m-0 text-[11px] font-medium text-gold-soft">
                  Vai trò mở rộng: {palaceCtx.extendedRoles.shortRole}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  onClick={() => triggerSelectedPalace(false)}
                  className="shrink-0 bg-primary text-xs text-primary-foreground"
                >
                  <BookOpen className="mr-1.5 size-3.5" aria-hidden="true" />
                  Luận giải cung {target.palaceName}
                </Button>
              </div>
            </div>

            {/* HỒ SƠ ĐỊNH VỊ & VẬN HẠN CỦA CUNG (2 cột Desktop / 1 cột Mobile) */}
            <section
              aria-label="Hồ sơ định vị và vận hạn của cung"
              className="space-y-3 rounded-xl border border-border-gold bg-card-soft/65 p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border/70 pb-2">
                <span className="font-heading text-sm font-bold text-foreground">
                  Hồ Sơ Định Vị &amp; Vận Hạn Của Cung
                </span>
                <span className="rounded-full border border-border-gold bg-accent px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                  {layered.viewYear} ({layered.viewYearStemBranch}) · Th{layered.viewLunarMonth} ÂL
                </span>
              </div>

              {isSelectedLaiNhan && (
                <div className="rounded-lg border border-gold/80 bg-accent/55 px-2.5 py-2 text-[11px]">
                  <strong className="text-foreground">Lai Nhân Cung ({foundationProfile.laiNhanPalace.categoryLabelVi}):</strong>{' '}
                  <span className="text-muted-foreground">{foundationProfile.laiNhanPalace.karmaDynamicsVi}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {/* 1. Can Chi & Con Giáp */}
                <div className="rounded-lg border border-border/80 bg-card p-2.5">
                  <div className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                    Can Chi &amp; Con Giáp
                  </div>
                  <div className="mt-1 font-semibold text-foreground">
                    {layered.palaceStemBranch} · hành {layered.palaceElement}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    Con giáp: <strong className="text-foreground">{layered.zodiacAnimal}</strong> ({layered.branchGroup} · {layered.branchGroupRole} · {layered.zodiacDirection})
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Bản Mệnh trên Đất:{' '}
                    <strong className="text-foreground">
                      {foundationProfile.elementOnLandAnalysis.byPalace[selectedPalaceKey].banMenhVsLandLabel}
                    </strong>
                  </div>
                </div>

                {/* 2. Đất Vòng Trường Sinh */}
                <div className="rounded-lg border border-border/80 bg-card p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                      Đất Vòng Trường Sinh
                    </span>
                    <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-gold-soft">
                      {layered.changShengStage.energyGroup}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-foreground">
                    {layered.changShengStage.name} tại {target.palaceName}
                  </div>
                  <p className="mt-0.5 mb-0 text-[11px] leading-snug text-muted-foreground">
                    {layered.changShengStage.palaceInterpretation}
                  </p>
                </div>

                {/* 2B. Tuần – Triệt & Liên Kết Cung */}
                <div className="rounded-lg border border-border/80 bg-card p-2.5 sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-wider text-cinnabar-text uppercase">
                      Tuần – Triệt &amp; Liên Kết 5 Lớp
                    </span>
                    <span className="rounded bg-card-soft px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                      {palaceTT.statusLabelVi}
                    </span>
                  </div>
                  <p className="mt-1 mb-0 text-[11px] leading-snug text-muted-foreground">
                    {palaceTT.directTuan || palaceTT.directTriet
                      ? palaceTT.palaceSpecificNarrativeVi
                      : palaceTT.earlyVsLateLifeVi}
                  </p>
                  {palaceTT.starInteractions.length > 0 && (
                    <p className="mt-1 mb-0 text-[11px] leading-snug text-foreground/90">
                      {palaceTT.starInteractions[0]}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>
                      Lục Hại: <strong className="text-foreground">{palaceConn.lucHai.palaceName} ({palaceConn.lucHai.stemBranch})</strong>
                    </span>
                    {palaceConn.flankingPatterns.length > 0 && (
                      <span>
                        Bộ Giáp:{' '}
                        <strong className="text-gold-soft">
                          {palaceConn.flankingPatterns.map((fp) => fp.name).join(', ')}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                {/* 3. Đại Vận */}
                <div
                  className={cn(
                    'rounded-lg border p-2.5',
                    layered.isCurrentMajorPeriod
                      ? 'border-gold bg-accent/45'
                      : 'border-border/80 bg-card',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                      Đại Vận
                    </span>
                    {layered.isCurrentMajorPeriod && (
                      <span className="rounded bg-gold/25 px-1.5 py-0.5 text-[9px] font-bold text-foreground">
                        Đại Vận hiện tại
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Khoảng tuổi cung: <strong className="text-foreground">{layered.majorPeriodRange}</strong> · Đang xem:{' '}
                    <strong className="text-foreground">{layered.activeMajorPeriodName}</strong>
                  </div>
                  <div className="mt-1 text-[11px] text-foreground">
                    Vai trò cung: <strong className="text-primary">{layered.majorPeriodPalaceName}</strong>
                  </div>
                </div>

                {/* 4. Lưu Niên */}
                <div
                  className={cn(
                    'rounded-lg border p-2.5',
                    layered.isAnnualNatalPalace
                      ? 'border-cinnabar/55 bg-cinnabar-soft/45'
                      : 'border-border/80 bg-card',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-wider text-cinnabar-text uppercase">
                      Lưu Niên (Năm xem hạn)
                    </span>
                    {layered.isAnnualNatalPalace && (
                      <span className="rounded bg-cinnabar px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">
                        Lưu Thái Tuế
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Năm <strong className="text-foreground">{layered.viewYear} ({layered.viewYearStemBranch})</strong>
                  </div>
                  <div className="mt-1 text-[11px] text-foreground">
                    Vai trò cung: <strong className="text-cinnabar-text">{layered.annualPalaceName}</strong>
                    {layered.isAnnualNatalPalace ? ' (Lưu Thái Tuế tọa thủ)' : ''}
                  </div>
                </div>

                {/* 5. Tiểu Vận (Tiểu Hạn) */}
                <div
                  className={cn(
                    'rounded-lg border p-2.5',
                    layered.isCurrentMinorLimit
                      ? 'border-primary/65 bg-primary/10'
                      : 'border-border/80 bg-card',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                      Tiểu Vận (Tiểu Hạn)
                    </span>
                    {layered.isCurrentMinorLimit && (
                      <span className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">
                        Cung Tiểu Vận {layered.viewYear}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Chi Tiểu Vận: <strong className="text-foreground">{layered.minorLimitBranch}</strong> (mốc {layered.minorLimitAge} tuổi âm)
                  </div>
                  <div className="mt-1 text-[11px] text-foreground">
                    Cung hạn Tiểu Vận: <strong className="text-primary">{layered.minorLimitPalaceName}</strong>
                  </div>
                </div>

                {/* 6. Lưu Nguyệt (Tháng xem hạn) */}
                <div
                  className={cn(
                    'rounded-lg border p-2.5',
                    layered.isSelectedLunarMonth
                      ? 'border-gold bg-accent/55'
                      : 'border-border/80 bg-card',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                      Lưu Nguyệt (Tháng xem hạn)
                    </span>
                    {layered.isSelectedLunarMonth && (
                      <span className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">
                        Tháng đang xem
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Tháng <strong className="text-foreground">{layered.lunarMonthNumber} Âm lịch</strong> · Can Chi:{' '}
                    <strong className="text-foreground">{layered.lunarMonthStemBranch}</strong>
                  </div>
                  <div className="mt-1 text-[11px] text-foreground">
                    Vai trò Lưu Nguyệt: <strong className="text-gold-soft">{layered.monthlyPalaceName}</strong>
                  </div>
                </div>
              </div>

              {/* 7. Phi Hóa của cung (4 thẻ màu + Phi Hóa bay vào cung) */}
              <div className="space-y-2 border-t border-border/70 pt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-semibold text-foreground">
                    Phi Tinh Tứ Hóa từ Can {layered.palaceFlyingStars.sourceStem} (Cung {target.palaceName})
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    4 Mũi tên nhân quả
                  </Badge>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {(
                    [
                      {
                        arrow: layered.palaceFlyingStars.loc,
                        cardCls: 'border-border-gold bg-accent/45',
                        titleCls: 'text-gold-soft',
                      },
                      {
                        arrow: layered.palaceFlyingStars.quyen,
                        cardCls: 'border-gold/55 bg-card',
                        titleCls: 'text-foreground',
                      },
                      {
                        arrow: layered.palaceFlyingStars.khoa,
                        cardCls: 'border-border bg-card-soft/65',
                        titleCls: 'text-gold-soft',
                      },
                      {
                        arrow: layered.palaceFlyingStars.ky,
                        cardCls: 'border-cinnabar/45 bg-cinnabar-soft/45',
                        titleCls: 'text-cinnabar-text',
                      },
                    ] as const
                  ).map(({ arrow, cardCls, titleCls }) => {
                    const isOppositeKy = arrow.transformation === 'Hóa Kỵ' && arrow.isOppositeSelf;
                    const extRole = deepAnalytics.palaceContext[arrow.targetPalaceKey]?.extendedRoles.shortRole;
                    return (
                      <button
                        key={arrow.transformation}
                        type="button"
                        onClick={() => onSelectPalace(arrow.targetPalaceKey)}
                        className={cn(
                          'rounded-lg border p-2 text-left transition-colors hover:border-gold',
                          cardCls,
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className={cn('font-bold', titleCls)}>
                            {arrow.transformation} ({arrow.star})
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {arrow.isSelf && (
                              <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                                Tự Hóa
                              </span>
                            )}
                            {isOppositeKy && (
                              <span className="rounded bg-cinnabar px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">
                                Phi Kỵ xung đối cung
                              </span>
                            )}
                            {!isOppositeKy && arrow.isOppositeSelf && (
                              <span className="rounded bg-gold/25 px-1.5 py-0.5 text-[9px] font-bold text-foreground">
                                Xung đối cung
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-foreground">
                          → Cung {arrow.targetPalace} ({arrow.targetStemBranch})
                        </div>
                        {extRole && (
                          <div className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                            {extRole}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Phi Hóa bay vào cung P (`incomingFlyingStars`) */}
                <div className="rounded-lg border border-border/70 bg-card px-2.5 py-2 text-[11px]">
                  <span className="font-semibold text-foreground">
                    Phi Hóa bay vào cung {target.palaceName} ({layered.incomingFlyingStars.length}):
                  </span>{' '}
                  {layered.incomingFlyingStars.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {layered.incomingFlyingStars.map((inc, idx) => (
                        <button
                          key={`${inc.sourcePalaceKey}-${inc.transformation}-${idx}`}
                          type="button"
                          onClick={() => onSelectPalace(inc.sourcePalaceKey)}
                          className={cn(
                            'rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:border-gold',
                            inc.transformation === 'Hóa Kỵ'
                              ? 'border-cinnabar/40 bg-cinnabar-soft/50 text-cinnabar-text'
                              : 'border-border-gold/70 bg-accent/45 text-foreground',
                          )}
                        >
                          {inc.sourcePalace} ({inc.sourceStem}) → {inc.transformation.replace('Hóa ', 'H.')} ({inc.star})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">
                      Không có cung nào phi Tứ Hóa trực tiếp nhập cung này.
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Vô Chính Diệu Borrowed Stars */}
            {target.isVoChinhDieu && target.borrowedMajorStars && target.borrowedMajorStars.length > 0 && (
              <div className="rounded-xl border border-dashed border-gold bg-accent/45 p-3 text-xs">
                <div className="font-semibold text-foreground">
                  Cung Vô Chính Diệu — Tham chiếu chính tinh từ đối cung ({target.borrowedMajorStars[0].fromPalaceName} · {target.borrowedMajorStars[0].fromBranch})
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {target.borrowedMajorStars.map((b) => (
                    <Badge key={b.name} variant="outline" className="text-[11px]">
                      Mượn: {b.name} ({b.nameZh}) · {b.brightness || '—'}
                    </Badge>
                  ))}
                </div>
                <p className="mt-1 mb-0 text-[11px] text-muted-foreground">
                  {target.borrowedMajorStars[0].note}
                </p>
              </div>
            )}

            {/* Ngũ hành Địa Chi ↔ Sao, Vòng Tràng Sinh & Sao Lưu kích hoạt */}
            <div className="space-y-2 rounded-xl border border-border-gold/70 bg-card-soft/55 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-semibold text-foreground">
                  Ngũ Hành Địa Chi ({target.branch} · {target.element}) &amp; Nội Lực
                </span>
                <div className="flex flex-wrap gap-1">
                  {elemDyn.hasConflictMediation && (
                    <span className="rounded-full border border-gold bg-accent px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                      Thông quan điều hòa
                    </span>
                  )}
                  {elemDyn.hasMaleficElementBoost && (
                    <span className="rounded-full border border-cinnabar/40 bg-cinnabar-soft px-2 py-0.5 text-[10px] font-semibold text-cinnabar-text">
                      Địa Chi trợ lực Sát tinh
                    </span>
                  )}
                </div>
              </div>
              <p className="m-0 leading-relaxed text-muted-foreground">{elemDyn.summaryVi}</p>
              <div className="rounded-lg border border-border/70 bg-card px-2.5 py-2 text-[11px]">
                <strong className="text-foreground">Vòng Tràng Sinh — Đất {palaceCtx.trangSinhStage.name}:</strong>{' '}
                <span className="text-muted-foreground">{palaceCtx.trangSinhStage.meaningVi}</span>
                {palaceCtx.trangSinhStage.contrastWarning && (
                  <div className="mt-1 font-medium text-cinnabar-text">
                    Lưu ý vỏ ngoài – nội lực: {palaceCtx.trangSinhStage.contrastWarning}
                  </div>
                )}
              </div>
              {(palaceCtx.annualStarsAtPalace.length > 0 || palaceDoubleStars.length > 0) && (
                <div className="space-y-1 border-t border-border/60 pt-2 text-[11px]">
                  {palaceCtx.annualStarsAtPalace.length > 0 && (
                    <div>
                      <span className="font-semibold text-foreground">Sao lưu năm {deepAnalytics.targetYear}:</span>{' '}
                      <span className="text-muted-foreground">{palaceCtx.annualStarsAtPalace.join(', ')}</span>
                    </div>
                  )}
                  {palaceDoubleStars.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <span className="font-semibold text-primary">Song Tinh kích hoạt:</span>
                      {palaceDoubleStars.slice(0, 4).map((ds) => (
                        <span
                          key={ds.id}
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                            ds.polarity === 'cat'
                              ? 'border-gold bg-accent text-gold-soft'
                              : ds.polarity === 'hung'
                                ? 'border-cinnabar/40 bg-cinnabar-soft text-cinnabar-text'
                                : 'border-border bg-card text-foreground',
                          )}
                        >
                          {ds.pairName} ({ds.matchTypeLabel})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Tam phương tứ chính, Giáp cung & Nhị hợp navigation */}
            <div className="space-y-2 rounded-xl border border-border bg-card-soft/50 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <GitBranch className="size-3.5 text-primary" />
                Tam Phương Tứ Chính, Giáp Cung &amp; Nhị Hợp
              </div>
              <div className="flex flex-wrap gap-1.5">
                {subgraph.trines.map((t) => (
                  <button
                    key={t.palaceKey}
                    type="button"
                    onClick={() => onSelectPalace(t.palaceKey)}
                    className="rounded-md border border-border-gold bg-card px-2 py-1 text-[0.72rem] font-medium hover:bg-accent"
                  >
                    Tam hợp: <strong>{t.palaceName}</strong> ({t.branch})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onSelectPalace(subgraph.opposite.palaceKey)}
                  className="rounded-md border border-cinnabar/40 bg-card px-2 py-1 text-[0.72rem] font-medium hover:bg-cinnabar-soft"
                >
                  Xung chiếu: <strong>{subgraph.opposite.palaceName}</strong> ({subgraph.opposite.branch})
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPalace(subgraph.sixHarmony.palaceKey)}
                  className="rounded-md border border-border-gold bg-card px-2 py-1 text-[0.72rem] font-medium hover:bg-accent"
                >
                  Nhị hợp: <strong>{subgraph.sixHarmony.palaceName}</strong> ({subgraph.sixHarmony.branch})
                </button>
                {subgraph.flanking.map((fl) => (
                  <button
                    key={fl.palaceKey}
                    type="button"
                    onClick={() => onSelectPalace(fl.palaceKey)}
                    className="rounded-md border border-border bg-card px-2 py-1 text-[0.72rem] font-medium text-muted-foreground hover:border-gold hover:text-foreground"
                  >
                    Giáp cung: <strong className="text-foreground">{fl.palaceName}</strong> ({fl.branch})
                  </button>
                ))}
              </div>
            </div>

            {/* Structured Palace Summary — Separate Cát Khí vs Hung Khí & Rủi Ro Nghiêm Trọng */}
            {(() => {
              const isSeverePalace =
                palaceRisk.riskLevel === 'critical' || palaceRisk.riskLevel === 'high';
              const severityBadgeText =
                palaceRisk.riskLevel === 'critical'
                  ? 'Nguy cơ đặc biệt'
                  : palaceRisk.riskLevel === 'high'
                    ? 'Cảnh báo cao'
                    : RISK_LEVEL_LABELS_VI[palaceRisk.riskLevel];

              const hungRiskBlock = (
                <div
                  className={cn(
                    'rounded-xl border p-3 space-y-2',
                    palaceRisk.riskLevel === 'critical'
                      ? 'border-red-800/75 bg-red-950/[0.06] dark:border-red-500/60 dark:bg-red-950/30'
                      : palaceRisk.riskLevel === 'high'
                        ? 'border-cinnabar/60 bg-cinnabar-soft/40'
                        : 'border-cinnabar/35 bg-cinnabar-soft/20',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-cinnabar-text">
                      {isSeverePalace ? (
                        <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
                      )}
                      Hung Khí &amp; Rủi Ro Nghiêm Trọng
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[10px] font-bold',
                        palaceRisk.riskLevel === 'critical'
                          ? 'border-red-800/80 bg-red-950/15 text-red-900 dark:border-red-400/70 dark:bg-red-950/60 dark:text-red-200'
                          : palaceRisk.riskLevel === 'high'
                            ? 'border-cinnabar/70 bg-cinnabar-soft text-cinnabar-text'
                            : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      {severityBadgeText}
                    </Badge>
                  </div>

                  {isSeverePalace && (
                    <p className="m-0 text-[11.5px] font-medium leading-relaxed text-foreground">
                      {palaceRisk.candidHeadlineVi}
                    </p>
                  )}

                  {palaceRisk.findings.length > 0 && (
                    <div className="space-y-1.5">
                      {palaceRisk.findings.map((f, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-cinnabar/30 bg-card/90 p-2 space-y-1 text-[11px]"
                        >
                          <div className="font-bold text-cinnabar-text">
                            {RISK_CATEGORY_LABELS_VI[f.category]} — {f.headlineVi}
                          </div>
                          <p className="m-0 leading-relaxed text-foreground/95">{f.detailVi}</p>
                          <p className="m-0 leading-relaxed text-muted-foreground">
                            <strong className="text-foreground">Phòng thủ bắt buộc:</strong>{' '}
                            {f.defensiveProtocolVi}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {palaceRisk.severeResidentMalefics.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10.5px] font-bold uppercase tracking-wide text-cinnabar-text">
                        Mặt xấu thực tế của từng sát tinh / chính tinh hãm bản cung:
                      </div>
                      <ul className="mt-0.5 mb-0 list-disc space-y-1 pl-4 text-[11px] text-foreground/90">
                        {palaceRisk.severeResidentMalefics.map((m) => (
                          <li key={m.name}>
                            <strong>
                              {m.name}
                              {m.brightness ? ` (${m.brightness})` : ''}:
                            </strong>{' '}
                            {m.severeShadowAndRisk}{' '}
                            <span className="text-muted-foreground">
                              <em>Phòng thủ:</em> {m.defensiveProtocol}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {palaceReport.sectionsV5.J_cautionPoints.length > 0 &&
                    palaceRisk.findings.length === 0 && (
                      <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-muted-foreground">
                        {palaceReport.sectionsV5.J_cautionPoints.map((f, idx) => (
                          <li key={idx}>{f}</li>
                        ))}
                      </ul>
                    )}

                  <div className="rounded-md border border-border/70 bg-card/80 px-2.5 py-1.5 text-[10.5px] text-muted-foreground">
                    <strong className="text-foreground">
                      Đánh giá cứu giải ({palaceRisk.mitigationScore}/100):
                    </strong>{' '}
                    {palaceRisk.mitigationNoteVi}
                  </div>
                </div>
              );

              const catStrengthBlock = (
                <div className="rounded-xl border border-border-gold/70 bg-accent/25 p-3 space-y-1.5">
                  <div className="font-bold text-gold-soft">Cát Khí (Điểm Mạnh &amp; Nâng Đỡ)</div>
                  {isSeverePalace && palaceRisk.unmitigatedDanger ? (
                    <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
                      Bản cung hiện <strong className="text-foreground">chưa có điểm tựa cát tinh đủ mạnh</strong> để tự triệt tiêu hung cách gốc; mọi sự ổn định phụ thuộc vào kỷ luật phòng thủ chủ động.
                    </p>
                  ) : palaceReport.sectionsV5.I_favorablePoints.length > 0 ? (
                    <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-foreground/90">
                      {palaceReport.sectionsV5.I_favorablePoints.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="m-0 text-[11px] text-muted-foreground">
                      Cát khí bản cung ở mức vừa phải, chủ yếu trông vào kỷ luật tự thân và cát tinh chiếu từ Tam Phương.
                    </p>
                  )}
                </div>
              );

              return (
                <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      Cấu Trúc Cung {target.palaceName}
                    </span>
                    <Badge variant="outline">{palaceReport.statusLabel}</Badge>
                  </div>

                  {isSeverePalace ? (
                    <>
                      {hungRiskBlock}
                      <p className="m-0 leading-relaxed text-foreground">
                        {palaceReport.sectionsV5.A_overview}
                      </p>
                      {catStrengthBlock}
                    </>
                  ) : (
                    <>
                      <p className="m-0 leading-relaxed text-foreground">
                        {palaceReport.sectionsV5.A_overview}
                      </p>
                      <div className="grid grid-cols-1 gap-2.5">
                        {catStrengthBlock}
                        {(palaceRisk.severeResidentMalefics.length > 0 ||
                          palaceReport.sectionsV5.J_cautionPoints.length > 0) &&
                          hungRiskBlock}
                      </div>
                    </>
                  )}

                  <div className="rounded-lg bg-card-soft/70 p-2.5 text-[0.74rem]">
                    <strong className="text-foreground">
                      Vận hạn {chart.annualLayer.targetYear}:
                    </strong>{' '}
                    <span className="text-muted-foreground">
                      {palaceReport.sectionsV5.K_temporalAnalysis}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Star Interactions */}
            {starInteractions.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-border bg-card p-3.5 text-xs">
                <div className="font-semibold text-foreground">
                  Tương Tác Tổ Hợp Sao ({starInteractions.length})
                </div>
                {starInteractions.slice(0, 5).map((inter) => (
                  <div key={inter.interactionId} className="rounded-lg border border-border/70 bg-card-soft/40 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{inter.name}</span>
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 text-[10px] font-bold',
                          inter.polarity === 'supporting'
                            ? 'bg-accent text-gold-soft'
                            : inter.polarity === 'limiting'
                              ? 'bg-cinnabar-soft text-cinnabar-text'
                              : 'bg-card-soft text-foreground',
                        )}
                      >
                        {inter.polarity === 'supporting'
                          ? 'Trợ lực'
                          : inter.polarity === 'limiting'
                            ? 'Kiềm chế'
                            : 'Đan xen'}
                      </span>
                    </div>
                    <p className="mt-0.5 mb-0 text-[11px] text-muted-foreground">{inter.explanation}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Clickable Stars List (deduplicated Tứ Hóa: never repeat standalone Hóa row when already badged on host star) */}
            {(() => {
              const coveredTuHoa = new Set<string>();
              for (const st of target.stars) {
                if (st.category === 'tu_hoa') continue;
                if (st.tuHoa) coveredTuHoa.add(st.tuHoa);
                for (const tr of st.transformations) {
                  if (tr.layer === 'natal') coveredTuHoa.add(tr.type);
                }
              }
              const displayStars = target.stars.filter(
                (st) => !(st.category === 'tu_hoa' && coveredTuHoa.has(st.name)),
              );
              return (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-foreground">
                    Toàn bộ sao tại cung {target.palaceName} ({displayStars.length}) — bấm để xem chi tiết
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {displayStars.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onSelectStar?.(s);
                          setActiveTab('star');
                        }}
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[0.7rem] font-medium transition-colors',
                          s.category === 'chinh_tinh'
                            ? 'border-gold bg-primary text-primary-foreground'
                            : 'border-border bg-card text-foreground hover:border-gold',
                          selectedStar?.id === s.id && 'ring-2 ring-gold',
                        )}
                      >
                        {s.name}
                        {s.brightness ? ` (${s.brightness})` : ''}
                        {s.transformations.length > 0
                          ? ` · ${s.transformations.map((t) => t.type.replace('Hóa ', t.layer === 'natal' ? 'H.' : t.layer === 'major_period' ? 'ĐH.' : 'L.')).join(', ')}`
                          : ''}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {/* TAB 2: INTERACTIVE STAR INSPECTOR */}
        {activeTab === 'star' && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1 border-b border-border pb-2.5">
              {target.stars
                .filter((st) => {
                  if (st.category !== 'tu_hoa') return true;
                  return !target.stars.some(
                    (host) =>
                      host.category !== 'tu_hoa' &&
                      (host.tuHoa === st.name ||
                        host.transformations.some((tr) => tr.layer === 'natal' && tr.type === st.name)),
                  );
                })
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectStar?.(s)}
                    className={cn(
                      'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                      inspectedStar?.id === s.id
                        ? 'border-gold bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.name}
                  </button>
                ))}
            </div>

            {inspectedStar ? (
              <div className="space-y-3 rounded-xl border border-border-gold bg-card p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Star className="size-4 text-gold" />
                      <h3 className="m-0 font-heading text-base font-bold text-foreground">
                        {inspectedStar.name}
                        {inspectedStarReg?.nameZh ? ` (${inspectedStarReg.nameZh})` : ''}
                      </h3>
                    </div>
                    <p className="mt-0.5 mb-0 text-[11px] text-muted-foreground">
                      Tọa thủ tại cung <strong>{target.palaceName}</strong> ({target.stem} {target.branch}) · Hành{' '}
                      <strong>{inspectedStar.element}</strong> · Độ sáng:{' '}
                      <strong>{inspectedStar.brightness || 'Bình hòa'}</strong>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => triggerStarFocus(inspectedStar, false)}
                    className="shrink-0 bg-primary text-[11px] text-primary-foreground"
                  >
                    <Star className="mr-1 size-3" aria-hidden="true" />
                    Luận sao chuyên sâu
                  </Button>
                </div>

                {inspectedStarReg && (
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-card-soft/70 p-2.5 text-[11px]">
                    <div>
                      <span className="text-muted-foreground">Âm Dương / Tính:</span>{' '}
                      <strong className="text-foreground">
                        {inspectedStarReg.yinYang} · {inspectedStarReg.nature === 'cat' ? 'Cát tinh' : 'Sát / Hung tinh'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Vòng sao:</span>{' '}
                      <strong className="text-foreground">
                        {STAR_RING_LABEL_VI[inspectedStarReg.ring] ?? 'Phụ tinh chuyên biệt'}
                      </strong>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Cách an sao truyền thống:</span>{' '}
                      <span className="text-foreground">{inspectedStarReg.placementRule}</span>
                    </div>
                  </div>
                )}

                {inspectedStarCtx && (
                  <div className="space-y-2">
                    <div>
                      <div className="font-semibold text-foreground">
                        Ý nghĩa đặt tại cung {target.palaceName}:
                      </div>
                      <p className="mt-0.5 mb-0 leading-relaxed text-muted-foreground">
                        {inspectedStarCtx.palaceMeaning}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-border-gold bg-accent/40 p-2.5">
                        <div className="font-semibold text-gold-soft">Tổ hợp trợ lực & Khi sáng</div>
                        <p className="mt-0.5 mb-0 text-[11px] text-foreground/90">
                          {inspectedStarCtx.entry.brightnessGuidance.mieuVuong}
                        </p>
                      </div>
                      <div className="rounded-lg border border-cinnabar/30 bg-cinnabar-soft/40 p-2.5">
                        <div className="font-semibold text-cinnabar-text">Lưu tâm & Khi hãm địa</div>
                        <p className="mt-0.5 mb-0 text-[11px] text-foreground/90">
                          {inspectedStarCtx.entry.brightnessGuidance.hamDia}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">Chọn một sao bất kỳ trên lá số để xem phân tích chi tiết.</p>
            )}
          </div>
        )}

        {/* TAB 3: PATTERNS */}
        {activeTab === 'patterns' && (
          <div className="space-y-3">
            {chart.validationReport && (
              <div className="rounded-xl border border-border-gold bg-accent/35 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <ShieldCheck className="size-4 text-gold" />
                    Kiểm Định Thuật Toán An Sao
                  </span>
                  <Badge variant="outline">Đạt chuẩn</Badge>
                </div>
                <p className="mt-1 mb-0 text-[11px] text-muted-foreground">
                  Đã kiểm tra đủ {chart.validationReport.totalChecksRun} quy tắc (12 cung, 108 sao, Tứ Hóa, Tuần/Triệt, lịch pháp).
                </p>
              </div>
            )}

            {chart.patterns.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Lá số vận hành theo thế phối hợp đa cung và Tứ Hóa thay vì một cách cục đơn lẻ.
              </p>
            ) : (
              chart.patterns.map((pat) => (
                <div key={pat.patternId} className="space-y-2 rounded-xl border border-border bg-card p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-heading text-sm font-bold text-foreground">{pat.name}</div>
                    <Badge variant={pat.status === 'qualified' ? 'default' : 'outline'}>
                      {pat.statusLabel}
                    </Badge>
                  </div>
                  <p className="m-0 text-muted-foreground">{pat.summary}</p>
                  {pat.coreConditionsMet.length > 0 && (
                    <div className="text-[0.72rem] text-gold-soft">✓ {pat.coreConditionsMet.join(' · ')}</div>
                  )}
                  {pat.limitingFactors.length > 0 && (
                    <div className="text-[0.72rem] text-cinnabar-text">
                      ▲ Điểm cần tiết chế: {pat.limitingFactors.join(', ')}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: CLASSICAL SOURCES */}
        {activeTab === 'sources' && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <BookOpen className="size-3.5 text-gold-soft" />
                Tài Liệu Cổ Thư Tham Chiếu
              </span>
            </div>
            {localCitations.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-3 text-muted-foreground">
                Đang nạp dữ liệu cổ thư tham khảo cho cung này.
              </p>
            ) : (
              localCitations.map((c) => (
                <div key={c.id} className="space-y-1 rounded-xl border border-border bg-card p-3">
                  <div className="font-semibold text-foreground">{c.title}</div>
                  <div className="text-[11px] text-gold-soft">
                    {c.source_book} · {c.chapter}
                  </div>
                  <p className="m-0 leading-relaxed text-muted-foreground">
                    {c.content_vi || c.content_zh}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: SEPARATED AI INTERPRETATION & EXPERT CHAT */}
        {activeTab === 'ai' && (
          <div className="space-y-3">
            {/* Explicitly separated action buttons: Tổng quan lá số vs Luận cung Mệnh vs Cung đang chọn */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant={activeAiSpec.mode === 'chart_overview' ? 'default' : 'outline'}
                  disabled={isStreaming}
                  onClick={() => triggerChartOverview(false)}
                  className="text-xs"
                >
                  <Compass className="mr-1.5 size-3.5" />
                  Tổng quan lá số
                </Button>
                <Button
                  size="sm"
                  variant={activeAiSpec.mode === 'menh_palace' ? 'default' : 'outline'}
                  disabled={isStreaming}
                  onClick={() => triggerMenhPalace(false)}
                  className="text-xs"
                >
                  <UserCheck className="mr-1.5 size-3.5" />
                  Luận cung Mệnh
                </Button>
                {selectedPalaceKey !== 'menh' && (
                  <Button
                    size="sm"
                    variant={activeAiSpec.mode === 'palace_deep' ? 'default' : 'outline'}
                    disabled={isStreaming}
                    onClick={() => triggerSelectedPalace(false)}
                    className="text-xs"
                  >
                    <BookOpen className="mr-1.5 size-3.5" aria-hidden="true" />
                    Luận cung {target.palaceName}
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {isStreaming ? (
                  <Button size="sm" variant="destructive" onClick={stopStream} className="text-xs">
                    <Square className="mr-1 size-3" />
                    Dừng
                  </Button>
                ) : (
                  aiContent && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={retryActiveAi}
                      className="text-xs"
                      title="Viết lại bài luận mới cho mục đang xem"
                    >
                      <RefreshCw className="mr-1 size-3" />
                      Luận lại
                    </Button>
                  )
                )}
              </div>
            </div>

            {/* Reading Depth Toggle: Chuyên sâu toàn diện (Mặc định 100% sao) vs Tóm tắt nhanh */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card-soft/60 px-2.5 py-2 text-xs">
              <span className="text-[11px] font-medium text-muted-foreground">Chế độ đọc:</span>
              <div className="inline-flex rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Chế độ độ sâu bài luận">
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() => {
                    if (readingDetailMode === 'unabridged') return;
                    setReadingDetailMode('unabridged');
                    if (activeAiSpec.mode === 'chart_overview') {
                      void runAiTask({
                        mode: 'chart_overview',
                        subKey: 'overview',
                        scopeTitle: 'Tổng Quan Toàn Lá Số',
                        contextMarkdown: buildChartOverviewContext(chart),
                        userRequest: `Tổng hợp toàn diện lá số Tử Vi của ${chart.input.fullName || 'đương số'} cho năm ${chart.annualLayer.targetYear}.`,
                        detailModeOverride: 'unabridged',
                      });
                    } else if (activeAiSpec.mode === 'menh_palace' || activeAiSpec.mode === 'palace_deep') {
                      const pk = activeAiSpec.mode === 'menh_palace' ? 'menh' : selectedPalaceKey;
                      const pal = chart.palaces.find((p) => p.palaceKey === pk) ?? target;
                      void runAiTask({
                        mode: activeAiSpec.mode,
                        subKey: pk,
                        palaceKey: pk,
                        scopeTitle: `Luận Chuyên Sâu Cung ${pal.palaceName}`,
                        contextMarkdown: buildPalaceDeepContext(chart, pk),
                        userRequest: `Phân tích chuyên sâu 100% sao cung ${pal.palaceName} (${pal.stem} ${pal.branch}).`,
                        detailModeOverride: 'unabridged',
                      });
                    }
                  }}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    readingDetailMode === 'unabridged'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Chuyên sâu toàn diện (100% sao)
                </button>
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() => {
                    if (readingDetailMode === 'summary') return;
                    setReadingDetailMode('summary');
                    if (activeAiSpec.mode === 'chart_overview') {
                      void runAiTask({
                        mode: 'chart_overview',
                        subKey: 'overview',
                        scopeTitle: 'Tổng Quan Toàn Lá Số',
                        contextMarkdown: buildChartOverviewContext(chart),
                        userRequest: `Tóm tắt trọng tâm lá số Tử Vi của ${chart.input.fullName || 'đương số'} cho năm ${chart.annualLayer.targetYear}.`,
                        detailModeOverride: 'summary',
                      });
                    } else if (activeAiSpec.mode === 'menh_palace' || activeAiSpec.mode === 'palace_deep') {
                      const pk = activeAiSpec.mode === 'menh_palace' ? 'menh' : selectedPalaceKey;
                      const pal = chart.palaces.find((p) => p.palaceKey === pk) ?? target;
                      void runAiTask({
                        mode: activeAiSpec.mode,
                        subKey: pk,
                        palaceKey: pk,
                        scopeTitle: `Tóm Tắt Cung ${pal.palaceName}`,
                        contextMarkdown: buildPalaceDeepContext(chart, pk),
                        userRequest: `Tóm tắt trọng tâm cung ${pal.palaceName} (${pal.stem} ${pal.branch}).`,
                        detailModeOverride: 'summary',
                      });
                    }
                  }}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    readingDetailMode === 'summary'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Tóm tắt nhanh
                </button>
              </div>
            </div>

            {/* Active Scope Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-gold bg-card-soft/75 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-foreground">
                {isStreaming ? (
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                ) : (
                  <CheckCircle2 className="size-3.5 text-gold" />
                )}
                {stageLabel || `Đang xem: ${activeAiSpec.scopeTitle}`}
              </span>
              {cachedLabel && !isStreaming && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gold-soft">
                  <BookmarkCheck className="size-3.5" />
                  {cachedLabel}
                </span>
              )}
            </div>

            {aiError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Hệ thống đang tạm bận</div>
                    <p className="mt-0.5 mb-0">{aiError}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={retryActiveAi}
                  className="border-destructive/40 text-xs text-destructive"
                >
                  <RefreshCw className="mr-1 size-3.5" />
                  Thử lại
                </Button>
              </div>
            )}

            {aiContent ? (
              <div className="long-reading-section relative overflow-hidden rounded-xl border border-border-gold/75 bg-card p-4 sm:p-5">
                <RoyalCornerFiligree position="top-right" className="size-20" />
                <RoyalCornerFiligree position="bottom-left" className="size-20" />
                <div className="relative z-[1] mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-gold/60 pb-2.5">
                  <span className="font-heading text-base font-bold text-primary">
                    {activeAiSpec.scopeTitle}
                  </span>
                  <span className="rounded-full border border-border-gold bg-accent px-2 py-0.5 text-[10px] font-semibold text-gold-soft">
                    Năm xem hạn {chart.annualLayer.targetYear} ({chart.annualLayer.yearPillar.label})
                  </span>
                </div>
                {activeAiSpec.mode === 'expert_chat' && lastQuestion && (
                  <div className="relative z-[1] mb-3 rounded-lg border border-border-gold/50 bg-card-soft/70 px-3 py-2 text-xs text-foreground">
                    <span className="font-semibold text-gold-soft">Câu hỏi của bạn:</span>{' '}
                    <span>“{lastQuestion}”</span>
                  </div>
                )}
                <div className="editorial-reading-prose relative z-[1] text-[14px] leading-[1.72]">
                  <MarkdownRenderer content={aiContent} streaming={isStreaming} />
                </div>
              </div>
            ) : isStreaming ? (
              <div
                aria-busy="true"
                aria-label="Đang tổng hợp bài luận giải"
                className="space-y-3 rounded-xl border border-border-gold/70 bg-card p-4 sm:p-5"
              >
                <div className="royal-skeleton h-5 w-2/3 rounded-md" />
                <div className="royal-skeleton h-3.5 w-full rounded-md" />
                <div className="royal-skeleton h-3.5 w-11/12 rounded-md" />
                <div className="royal-skeleton h-3.5 w-4/5 rounded-md" />
                <div className="royal-skeleton h-16 w-full rounded-lg" />
              </div>
            ) : (
              !aiError && (
                <div className="rounded-xl border border-dashed border-border-gold bg-card/50 p-4 text-xs leading-relaxed text-muted-foreground">
                  Chọn <strong>Luận cung {target.palaceName}</strong> (hoặc <strong>Luận cung Mệnh</strong> /{' '}
                  <strong>Tổng quan lá số</strong>) để xem bài luận giải chuẩn 6 bước khai thác trọn 100% sao bản cung &amp; Tam Phương Tứ Chính.
                </div>
              )
            )}

            {/* Expert Chat Input + Multi-Turn Session Memory + 3 Smart Follow-Up Chips */}
            <div className="space-y-2.5 border-t border-border pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="zw-chat"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <MessageSquare className="size-3.5 text-primary" />
                  Hỏi Đáp Lá Số — Cố Vấn Tử Vi ({target.palaceName} · {chart.annualLayer.targetYear})
                </label>
                {chatHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatHistory([]);
                      setFollowUpQuestions([]);
                    }}
                    className="rounded-md border border-border bg-card-soft px-2 py-0.5 text-[10px] font-semibold text-muted-foreground hover:border-gold hover:text-foreground"
                  >
                    Đang nhớ {Math.ceil(chatHistory.length / 2)} lượt · Làm mới
                  </button>
                )}
              </div>

              {/* 3 Smart Follow-Up Question Chips */}
              <div className="space-y-1">
                <div className="text-[10px] font-semibold text-gold-soft">
                  Gợi ý câu hỏi nối tiếp theo lá số:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(followUpQuestions.length > 0 ? followUpQuestions : defaultFollowUps).map(
                    (suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={isStreaming}
                        onClick={() => {
                          setChatQuestion('');
                          triggerExpertQuestion(suggestion, true);
                        }}
                        className="min-h-[38px] rounded-lg border border-border-gold/70 bg-accent/45 px-2.5 py-1.5 text-left text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:bg-accent disabled:opacity-50"
                      >
                        {suggestion}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Textarea
                  id="zw-chat"
                  rows={2}
                  placeholder={`VD: Cung nào xấu nhất trong lá số của tôi? Hoặc: Năm ${chart.annualLayer.targetYear + 1} sự nghiệp thế nào?`}
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  className="min-h-[60px] text-base sm:text-xs"
                />
                <Button
                  type="button"
                  disabled={isStreaming || !chatQuestion.trim()}
                  onClick={() => {
                    const q = chatQuestion.trim();
                    setChatQuestion('');
                    triggerExpertQuestion(q, true);
                  }}
                  aria-label="Gửi câu hỏi cho Cố vấn Tử Vi"
                  className="h-auto min-w-[44px] shrink-0 bg-primary px-3 text-primary-foreground"
                >
                  <Send className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export const PalaceInspector = memo(PalaceInspectorInner);
PalaceInspector.displayName = 'PalaceInspector';

