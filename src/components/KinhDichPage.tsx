import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import type { CastingMetadata, LineType, ManualHexagramState } from '../types';
import type {
  InterpretHexagramPayload,
  InterpretStreamEvent,
  OllamaHealthResponse,
  RagCitation,
} from '../types/rag';
import { computeManualHexagramState } from '../utils/hexagram';
import { getHexagramFull, HEXAGRAMS_FULL } from '../data/hexagramsFull';
import { coinLineOptions } from '../data/shared';
import { heavenlyStems } from '../data/canchi';
import { synthesizeKinhDichReading } from '../lib/readings/synthesis';
import { saveReadingToLocalMemory } from '../lib/memory/localReadingMemory';
import CoinFlip from './ui/CoinFlip';
import HexagramSvg from './ui/HexagramSvg';
import OllamaStatusBar from './iching/OllamaStatusBar';
import HexagramClassicalPanel from './iching/HexagramClassicalPanel';
import ThinkingAccordion from './iching/ThinkingAccordion';
import MarkdownRenderer from './iching/MarkdownRenderer';
import ClassicalCitationsPanel from './iching/ClassicalCitationsPanel';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import '../styles/kinh-dich-vip.css';

type EntryTab = 'auto' | 'manual' | 'compendium';

const TOPICS = [
  'Sự nghiệp & Công danh',
  'Tài chính & Đầu tư',
  'Tình duyên & Gia đạo',
  'Học vấn & Thi cử',
  'Nhân sự & Hợp tác',
  'Quyết định cá nhân',
  'Tu dưỡng & Nội tâm',
];

const QUICK_QUESTIONS = [
  'Tôi có nên chuyển sang công việc mới trong giai đoạn này không?',
  'Dự án hợp tác hiện tại cần lưu ý rủi ro gì để đi đường dài?',
  'Mối quan hệ này nên chủ động tiến thêm hay giữ khoảng lặng quan sát?',
];

const DEFAULT_MANUAL_COINS = [7, 7, 7, 7, 7, 7];
const DISPLAY_ORDER = [5, 4, 3, 2, 1, 0]; // Hào 6 (trên) → Hào 1 (dưới)

interface KinhDichPageProps {
  defaultMode?: 'casting' | 'manual' | 'ai-reading';
  onModeChange?: (mode: 'casting' | 'manual' | 'ai-reading') => void;
}

const KinhDichPage: React.FC<KinhDichPageProps> = ({ defaultMode, onModeChange }) => {
  const [entryTab, setEntryTab] = useState<EntryTab>(
    defaultMode === 'manual' ? 'manual' : defaultMode === 'ai-reading' ? 'compendium' : 'auto',
  );

  // Form state
  const [topic, setTopic] = useState(TOPICS[0]);
  const [question, setQuestion] = useState('');
  const [notes, setNotes] = useState('');
  const [dayStem, setDayStem] = useState('Giáp');
  const [selectedCompendiumNo, setSelectedCompendiumNo] = useState<number>(11);

  // Coin casting state
  const [autoCoins, setAutoCoins] = useState<number[]>([]);
  const [manualCoins, setManualCoins] = useState<number[]>(DEFAULT_MANUAL_COINS);
  const [isFlipping, setIsFlipping] = useState(false);
  const [currentFaces, setCurrentFaces] = useState<number[]>([3, 3, 3]);
  const [flipId, setFlipId] = useState(0);

  // Finalized Hexagram State
  const [activeCoins, setActiveCoins] = useState<number[] | undefined>(undefined);
  const [metadata, setMetadata] = useState<CastingMetadata | null>(null);
  const [hexagramState, setHexagramState] = useState<ManualHexagramState | null>(null);

  // Ollama Health & Model Selection
  const [health, setHealth] = useState<OllamaHealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState('qwen3:8b');

  // Streaming Interpretation State
  const [enableThinking, setEnableThinking] = useState(false);
  const [streamStatus, setStreamStatus] = useState<'idle' | 'streaming' | 'done' | 'error'>('idle');
  const [thinkingText, setThinkingText] = useState('');
  const [isThinkingActive, setIsThinkingActive] = useState(false);
  const [markdownAnswer, setMarkdownAnswer] = useState('');
  const [citations, setCitations] = useState<RagCitation[]>([]);
  const [streamError, setStreamError] = useState<{ message: string; guideLine?: string } | null>(
    null,
  );
  const [streamDurationMs, setStreamDurationMs] = useState<number | undefined>(undefined);

  const abortRef = useRef<AbortController | null>(null);

  const fetchHealthSnapshot = useCallback(async (): Promise<OllamaHealthResponse> => {
    try {
      const resp = await fetch('/api/ai/health');
      if (!resp.ok) throw new Error('Health API error');
      return (await resp.json()) as OllamaHealthResponse;
    } catch {
      return {
        online: false,
        baseUrl: 'http://localhost:11434',
        configuredChatModel: 'qwen3:8b',
        configuredEmbedModel: 'qwen3-embedding:0.6b',
        numCtx: 8192,
        models: [],
        chatModels: [],
        embedModels: [],
        hasConfiguredChatModel: false,
        hasConfiguredEmbedModel: false,
        ragIndex: { ready: false, chunkCount: 0, hasVectors: false },
        guideLine: 'Chạy lệnh trong terminal để bật AI cục bộ: ollama serve && ollama pull qwen3:8b',
      };
    }
  }, []);

  const applyHealthSnapshot = useCallback((data: OllamaHealthResponse) => {
    setHealth(data);
    if (data.configuredChatModel) {
      setSelectedModel((prev) =>
        data.chatModels.length > 0 && !data.chatModels.includes(prev)
          ? data.configuredChatModel
          : prev || data.configuredChatModel,
      );
    }
    setHealthLoading(false);
  }, []);

  const checkOllamaHealth = useCallback(async () => {
    setHealthLoading(true);
    const data = await fetchHealthSnapshot();
    applyHealthSnapshot(data);
  }, [fetchHealthSnapshot, applyHealthSnapshot]);

  useEffect(() => {
    let active = true;
    void fetchHealthSnapshot().then((data) => {
      if (active) applyHealthSnapshot(data);
    });
    return () => {
      active = false;
    };
  }, [fetchHealthSnapshot, applyHealthSnapshot]);

  const buildCurrentMetadata = (qText: string): CastingMetadata => {
    const now = new Date();
    return {
      question: qText.trim() || 'Xin quẻ soi sáng phương hướng ứng xử hiện tại',
      topic,
      notes: notes.trim() || undefined,
      gregorianDate: now.toLocaleDateString('vi-VN'),
      localTime: now.toLocaleTimeString('vi-VN'),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      manualOverride: false,
    };
  };

  const resetInterpretationStream = () => {
    abortRef.current?.abort();
    setStreamStatus('idle');
    setThinkingText('');
    setIsThinkingActive(false);
    setMarkdownAnswer('');
    setCitations([]);
    setStreamError(null);
    setStreamDurationMs(undefined);
  };

  const finalizeHexagramWithCoins = useCallback(
    (coins: number[], customQuestion?: string) => {
      const effectiveQ = (customQuestion ?? question).trim() || QUICK_QUESTIONS[0];
      if (!question.trim()) setQuestion(effectiveQ);
      const state = computeManualHexagramState(coins, dayStem, effectiveQ);
      setActiveCoins(coins);
      setMetadata(buildCurrentMetadata(effectiveQ));
      setHexagramState(state);
      resetInterpretationStream();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayStem, notes, question, topic],
  );

  // Toss single coin line (1..6)
  const tossNextAutoLine = () => {
    if (isFlipping || autoCoins.length >= 6) return;
    setIsFlipping(true);
    setFlipId((n) => n + 1);

    const tossFace = () => (Math.random() < 0.5 ? 2 : 3);
    const f1 = tossFace();
    const f2 = tossFace();
    const f3 = tossFace();
    const sum = f1 + f2 + f3; // 6, 7, 8, 9
    setCurrentFaces([f1, f2, f3]);

    setTimeout(() => {
      setIsFlipping(false);
      setAutoCoins((prev) => {
        const next = [...prev, sum];
        if (next.length === 6) {
          finalizeHexagramWithCoins(next);
        }
        return next;
      });
    }, 1150);
  };

  // Instant 6-line toss
  const tossAllSixImmediately = () => {
    if (isFlipping) return;
    const tossFace = () => (Math.random() < 0.5 ? 2 : 3);
    const coins = Array.from({ length: 6 }, () => tossFace() + tossFace() + tossFace());
    setAutoCoins(coins);
    finalizeHexagramWithCoins(coins);
  };

  // Manual submission
  const handleManualSubmit = () => {
    finalizeHexagramWithCoins(manualCoins);
  };

  // Select directly from 64 Compendium (static hexagram lookup)
  const handleSelectCompendiumHexagram = (no: number) => {
    setSelectedCompendiumNo(no);
    const hex = getHexagramFull(no);
    if (!hex) return;
    const bits = `${hex.lower}${hex.upper}`;
    const coins = bits.split('').map((b) => (b === '1' ? 7 : 8));
    finalizeHexagramWithCoins(
      coins,
      question.trim() || `Chiêm nghiệm ý nghĩa quẻ ${hex.name} (${hex.chineseName ?? ''})`,
    );
  };

  const primaryFull = hexagramState ? getHexagramFull(hexagramState.primaryInfo.no) : undefined;
  const changedFull = hexagramState ? getHexagramFull(hexagramState.changedInfo.no) : undefined;

  const localSynthesis = useMemo(() => {
    if (!hexagramState || !metadata) return null;
    return synthesizeKinhDichReading({
      question: metadata.question,
      topic: metadata.topic,
      primaryHexagram: hexagramState.primaryInfo.name,
      primaryHexagramMeaning: primaryFull?.overallMeaning,
      changedHexagram: hexagramState.changedInfo.name,
      changedHexagramMeaning: changedFull?.overallMeaning,
      movingLines:
        hexagramState.movingLines.length > 0
          ? hexagramState.movingLines.join(', ')
          : 'Không có',
      sixLines: hexagramState.primaryLines.join(', '),
    });
  }, [hexagramState, metadata, primaryFull, changedFull]);

  // Trigger Streaming Interpretation via POST /api/ai/interpret
  const handleStartStreamingInterpret = async () => {
    if (!hexagramState) return;
    const effectiveQuestion = question.trim() || metadata?.question || QUICK_QUESTIONS[0];
    const updatedMeta = buildCurrentMetadata(effectiveQuestion);
    setMetadata(updatedMeta);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreamStatus('streaming');
    setThinkingText('');
    setIsThinkingActive(false);
    setMarkdownAnswer('');
    setCitations([]);
    setStreamError(null);
    setStreamDurationMs(undefined);

    const movingTexts = (primaryFull?.lines ?? [])
      .filter((l) => hexagramState.movingLines.includes(l.lineNo))
      .map((l) => ({
        lineNo: l.lineNo,
        originalText: l.originalText,
        translationVi: l.translationVi,
        modernAdvice: l.modernAdvice,
      }));

    const payload: InterpretHexagramPayload = {
      question: effectiveQuestion,
      topic,
      notes: notes.trim() || undefined,
      model: selectedModel,
      enableThinking,
      dayStem,
      castingTime: `${updatedMeta.localTime} ${updatedMeta.gregorianDate}`,
      primaryHexagram: {
        no: hexagramState.primaryInfo.no,
        name: hexagramState.primaryInfo.name,
        chineseName: primaryFull?.chineseName,
        symbol: primaryFull?.symbol,
        palace: hexagramState.primaryInfo.palace,
        palaceStage: hexagramState.primaryInfo.palaceStage,
        palaceElement: String(hexagramState.primaryInfo.palaceElement ?? ''),
        judgmentZh: primaryFull?.judgmentZh,
        judgment: primaryFull?.judgment,
        imageZh: primaryFull?.imageZh,
        image: primaryFull?.image,
      },
      changedHexagram: {
        no: hexagramState.changedInfo.no,
        name: hexagramState.changedInfo.name,
        chineseName: changedFull?.chineseName,
        symbol: changedFull?.symbol,
        judgmentZh: changedFull?.judgmentZh,
        judgment: changedFull?.judgment,
        imageZh: changedFull?.imageZh,
        image: changedFull?.image,
      },
      nuclearHexagram: {
        no: hexagramState.nuclearInfo.no,
        name: hexagramState.nuclearInfo.name,
        chineseName: getHexagramFull(hexagramState.nuclearInfo.no)?.chineseName,
      },
      movingLines: hexagramState.movingLines,
      movingLineTexts: movingTexts,
      lineDetails: hexagramState.primaryDetails,
    };

    let accumulatedAnswer = '';

    try {
      const resp = await fetch('/api/ai/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let sseBuffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });

        const frames = sseBuffer.split('\n\n');
        sseBuffer = frames.pop() ?? '';

        for (const frame of frames) {
          const dataLine = frame
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!dataLine) continue;

          let evt: InterpretStreamEvent;
          try {
            evt = JSON.parse(dataLine.slice(6)) as InterpretStreamEvent;
          } catch {
            continue;
          }

          if (evt.type === 'citations') {
            setCitations(evt.citations);
          } else if (evt.type === 'thinking') {
            setIsThinkingActive(true);
            setThinkingText((prev) => prev + evt.delta);
          } else if (evt.type === 'delta') {
            setIsThinkingActive(false);
            accumulatedAnswer += evt.delta;
            setMarkdownAnswer(accumulatedAnswer);
          } else if (evt.type === 'error') {
            setIsThinkingActive(false);
            setStreamError({ message: evt.message, guideLine: evt.guideLine });
            setStreamStatus('error');
            return;
          } else if (evt.type === 'done') {
            setIsThinkingActive(false);
            setStreamDurationMs(evt.durationMs);
            setStreamStatus('done');
          }
        }
      }

      setStreamStatus((prev) => (prev === 'error' ? 'error' : 'done'));

      if (accumulatedAnswer.trim()) {
        saveReadingToLocalMemory({
          type: 'iching',
          question: effectiveQuestion,
          topic,
          hexagram: {
            primary: hexagramState.primaryInfo.name,
            changed: hexagramState.changedInfo.name,
            movingLines: hexagramState.movingLines,
          },
          synthesis: localSynthesis,
          aiAnswer: {
            questionEcho: effectiveQuestion,
            questionContext: {
              questionType: 'yes_no_decision',
              decisionType: 'general_guidance',
              mainObject: topic,
              userIntent: effectiveQuestion,
              riskLevel: 'medium',
              answerMode: 'reflection',
              requiredLens: ['iching'],
            },
            directAnswer: accumulatedAnswer.slice(0, 260),
            quickSummary: `${hexagramState.primaryInfo.name} → ${hexagramState.changedInfo.name}`,
            symbolicReading: {
              primaryHexagram: hexagramState.primaryInfo.name,
              changedHexagram: hexagramState.changedInfo.name,
              movingLines: hexagramState.movingLines.join(', ') || 'Tĩnh',
            },
            contextualInterpretation: accumulatedAnswer,
            synthesisSummary: localSynthesis?.oneLineSummary ?? '',
            psychologicalInterpretation: '',
            positionAnalyses: [],
            personalizationUsed: {
              memoryUsed: false,
              zodiacUsed: false,
              referenceUsed: true,
              synthesisUsed: true,
            },
            practicalAdvice: [],
            actionableAdvice: [],
            thingsToAvoid: [],
            decisionChecklist: [],
            riskNotes: [],
            confidenceLevel: 'high',
            decisionSignal: localSynthesis?.mainSignal ?? 'reflection',
            finalMessage: primaryFull?.image ?? 'Thuận lý tự nhiên, giữ tâm trung chính.',
          },
        });
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setIsThinkingActive(false);
        setStreamStatus(accumulatedAnswer ? 'done' : 'idle');
        return;
      }
      setIsThinkingActive(false);
      setStreamError({
        message:
          err instanceof Error
            ? err.message
            : 'Không thể kết nối luồng AI. Phần kinh văn bên trái vẫn hiển thị đầy đủ.',
        guideLine: `Bật Ollama local: ollama serve && ollama pull ${selectedModel}`,
      });
      setStreamStatus('error');
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleReset = () => {
    resetInterpretationStream();
    setHexagramState(null);
    setMetadata(null);
    setAutoCoins([]);
    setActiveCoins(undefined);
  };

  // Partial preview lines while tossing coins
  const partialAutoLines: LineType[] = Array.from({ length: 6 }, (_, i) => {
    const val = autoCoins[i];
    if (!val) return 'yin';
    return val === 7 || val === 9 ? 'yang' : 'yin';
  });
  const partialAutoMoving = autoCoins
    .map((v, i) => (v === 6 || v === 9 ? i + 1 : 0))
    .filter(Boolean);

  return (
    <div className="kd-zen-shell fade-in">
      <div className="kd-zen-inner mx-auto w-[min(var(--container),calc(100%-32px))] py-8 md:py-11">
        {/* Workspace Header + Compact Ollama Status Bar */}
        <div className="mb-7 flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
              <span className="seal-stamp size-5 text-[0.65rem]">卜</span>
              <span>Không Gian Vấn Đạo · Lục Hào Chu Dịch</span>
            </div>
            <h1 className="m-0 font-heading text-2xl font-bold text-foreground md:text-3xl">
              Lập Quẻ Kinh Dịch & Đối Chiếu Cổ Thư
            </h1>
          </div>

          <div className="w-full lg:max-w-[500px]">
            <OllamaStatusBar
              health={health}
              loading={healthLoading}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              onRefresh={checkOllamaHealth}
            />
          </div>
        </div>

        {/* ============================================================
            STAGE 1: RITUAL CASTING / HEXAGRAM INPUT (Before Result)
        ============================================================ */}
        {!hexagramState && (
          <div className="mx-auto max-w-[980px] space-y-6">
            {/* Step 1: Question & Context Card */}
            <div className="oriental-card p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 font-heading text-lg font-bold text-foreground">
                  1. Định Tâm & Khởi Ý Niệm Câu Hỏi
                </h2>
                <span className="text-xs text-muted-foreground">
                  Nhất sự nhất chiếm — Mỗi quẻ soi rõ một việc trọng tâm
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="kd-topic">Lĩnh vực cần soi chiếu</label>
                  <select
                    id="kd-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="h-11 rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="kd-stem">Thiên can ngày gieo (tính Lục Thú)</label>
                  <select
                    id="kd-stem"
                    value={dayStem}
                    onChange={(e) => setDayStem(e.target.value)}
                    className="h-11 rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {heavenlyStems.map((s) => (
                      <option key={s.name} value={s.name}>
                        Can ngày {s.name} ({s.element} · {s.polarity})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="kd-question">Câu hỏi của bạn</label>
                <Textarea
                  id="kd-question"
                  rows={2}
                  placeholder="Ví dụ: Tôi có nên chuyển sang vị trí mới trong quý này không?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="rounded-xl bg-background text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((sampleQ) => (
                    <button
                      key={sampleQ}
                      type="button"
                      onClick={() => setQuestion(sampleQ)}
                      className="rounded-lg border border-border bg-card-soft/70 px-2.5 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
                    >
                      + {sampleQ}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="kd-notes">Bối cảnh bổ sung (tùy chọn)</label>
                <Input
                  id="kd-notes"
                  placeholder="Hoàn cảnh thực tế, thời hạn hoặc điều bạn đang phân vân nhất..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>
            </div>

            {/* Step 2: Method Tabs */}
            <div className="oriental-card-gold p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <h2 className="m-0 font-heading text-lg font-bold text-foreground">
                  2. Phương Thức Lập Quẻ
                </h2>

                <div className="inline-flex flex-wrap rounded-xl border border-border bg-card-soft p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setEntryTab('auto');
                      onModeChange?.('casting');
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors',
                      entryTab === 'auto'
                        ? 'bg-background font-semibold text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Compass className="size-3.5" />
                    Gieo 3 Đồng Xu
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEntryTab('manual');
                      onModeChange?.('manual');
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors',
                      entryTab === 'manual'
                        ? 'bg-background font-semibold text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <SlidersHorizontal className="size-3.5" />
                    Nhập 6 Hào Ngoài Đời
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEntryTab('compendium');
                      onModeChange?.('ai-reading');
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors',
                      entryTab === 'compendium'
                        ? 'bg-background font-semibold text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Sparkles className="size-3.5" />
                    Tra Cứu 64 Quẻ
                  </button>
                </div>
              </div>

              {/* TAB A: 3-Coin Casting */}
              {entryTab === 'auto' && (
                <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
                  <div className="text-center">
                    <p className="m-0 text-xs font-semibold tracking-wider text-gold-soft uppercase">
                      Lần gieo thứ {Math.min(6, autoCoins.length + 1)} / 6 (từ Hào 1 lên Hào 6)
                    </p>
                    <CoinFlip faces={currentFaces} isFlipping={isFlipping} flipId={flipId} />

                    <div className="flex flex-wrap justify-center gap-2.5">
                      <Button
                        size="lg"
                        disabled={isFlipping || autoCoins.length >= 6}
                        onClick={tossNextAutoLine}
                        className="h-11 rounded-xl bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
                      >
                        {isFlipping
                          ? 'Đồng xu đang xoay...'
                          : `Gieo Hào ${autoCoins.length + 1}`}
                      </Button>

                      <Button
                        size="lg"
                        variant="outline"
                        disabled={isFlipping}
                        onClick={tossAllSixImmediately}
                        className="h-11 rounded-xl border-border-gold bg-background px-4 text-sm font-medium text-foreground hover:bg-card-soft"
                      >
                        <Zap className="mr-1.5 size-3.5 text-gold-soft" />
                        Lập nhanh 6 hào
                      </Button>
                    </div>

                    <p className="mt-3 mb-0 text-xs text-muted-foreground">
                      6 = Lão Âm (× Động) · 7 = Thiếu Dương · 8 = Thiếu Âm · 9 = Lão Dương (○ Động)
                    </p>
                  </div>

                  {/* Live Formation Preview */}
                  <div className="rounded-xl border border-border bg-card-soft/50 p-5 text-center">
                    <h3 className="m-0 font-heading text-base font-bold text-foreground">
                      Hình Tượng Sáu Hào Đang Lập
                    </h3>
                    {autoCoins.length === 0 ? (
                      <p className="my-10 text-sm italic text-muted-foreground">
                        Sáu hào sẽ hiển thị tuần tự từ Hào 1 (dưới cùng) lên Hào 6 (trên cùng)...
                      </p>
                    ) : (
                      <div className="mx-auto my-3 max-w-[230px]">
                        <HexagramSvg
                          lines={partialAutoLines.map((t, idx) =>
                            idx < autoCoins.length ? t : 'yin',
                          )}
                          movingLines={partialAutoMoving}
                          coinValues={autoCoins}
                          size="md"
                        />
                      </div>
                    )}
                    <div className="mt-2 flex justify-center gap-1.5">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <span
                          key={n}
                          className={cn(
                            'inline-block h-1.5 w-6 rounded-full transition-colors',
                            n <= autoCoins.length ? 'bg-gold' : 'bg-border',
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB B: Manual 6-Line Input */}
              {entryTab === 'manual' && (
                <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1.2fr_0.8fr]">
                  <div className="space-y-2.5">
                    {DISPLAY_ORDER.map((idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[120px_1fr] items-center gap-3 rounded-xl border border-border bg-card-soft/40 px-3.5 py-2"
                      >
                        <span className="text-xs font-semibold text-foreground">
                          Hào {idx + 1}
                          {idx === 5 ? ' (Thượng)' : idx === 0 ? ' (Sơ)' : ''}
                        </span>
                        <select
                          aria-label={`Chọn giá trị Hào ${idx + 1}`}
                          value={manualCoins[idx]}
                          onChange={(e) => {
                            const next = [...manualCoins];
                            next[idx] = Number(e.target.value);
                            setManualCoins(next);
                          }}
                          className="h-9 rounded-lg border border-input bg-background px-2.5 py-0 text-xs font-medium"
                        >
                          {coinLineOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.value} — {opt.label} ({opt.note})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}

                    <Button
                      size="lg"
                      onClick={handleManualSubmit}
                      className="mt-3 h-11 w-full rounded-xl bg-foreground text-sm font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
                    >
                      An Quẻ Lục Hào & Xem Kinh Văn
                    </Button>
                  </div>

                  {/* Live SVG Preview of Manual Selection */}
                  <div className="rounded-xl border border-border bg-card-soft/50 p-5 text-center">
                    <p className="m-0 text-xs font-bold tracking-wider text-gold-soft uppercase">
                      Xem Trước Sơ Đồ Quẻ
                    </p>
                    {(() => {
                      const preview = computeManualHexagramState(
                        manualCoins,
                        dayStem,
                        question || 'Preview',
                      );
                      const pFull = getHexagramFull(preview.primaryInfo.no);
                      return (
                        <>
                          <h4 className="mt-1 font-heading text-xl font-bold text-foreground">
                            {preview.primaryInfo.name}
                          </h4>
                          <p className="m-0 font-cjk text-sm text-muted-foreground">
                            {pFull?.symbol} {pFull?.chineseName}
                          </p>
                          <div className="mx-auto my-3 max-w-[220px]">
                            <HexagramSvg
                              lines={preview.primaryLines}
                              movingLines={preview.movingLines}
                              coinValues={manualCoins}
                              size="sm"
                            />
                          </div>
                          {preview.movingLines.length > 0 && (
                            <p className="m-0 text-xs text-cinnabar-text font-medium">
                              Biến sang: {preview.changedInfo.name}
                            </p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB C: 64 Hexagrams Quick Compendium Selector */}
              {entryTab === 'compendium' && (
                <div>
                  <p className="mt-0 mb-3 text-xs text-muted-foreground">
                    Chọn bất kỳ quẻ nào trong 64 quẻ Chu Dịch để đọc nguyên văn Thoán từ, Đại Tượng
                    truyện, 6 Hào từ và vấn đạo cùng Qwen AI:
                  </p>
                  <div className="grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                    {HEXAGRAMS_FULL.map((h) => (
                      <button
                        key={h.no}
                        type="button"
                        onClick={() => handleSelectCompendiumHexagram(h.no)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors hover:border-gold',
                          selectedCompendiumNo === h.no
                            ? 'border-border-gold bg-card-soft'
                            : 'border-border bg-background/70',
                        )}
                      >
                        <span className="font-cjk text-2xl leading-none text-gold-soft">
                          {h.symbol}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-foreground">
                            {h.no}. {h.name}
                          </div>
                          <div className="truncate font-cjk text-[0.7rem] text-muted-foreground">
                            {h.chineseName}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            STAGE 2: 2-COLUMN DESKTOP / MOBILE STACK RESULT & STREAMING AI
        ============================================================ */}
        {hexagramState && (
          <div className="space-y-6">
            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-md bg-card-soft px-2.5 py-1 font-semibold text-foreground">
                  {metadata?.topic}
                </span>
                <span>· Lập lúc {metadata?.localTime} ({metadata?.gregorianDate})</span>
                <span>· Can ngày {dayStem}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="rounded-lg border-border-gold text-xs"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Gieo / Chọn Quẻ Khác
              </Button>
            </div>

            {/* CORE 2-COLUMN NEO-ORIENTAL WORKSPACE */}
            <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
              {/* LEFT COLUMN (5/12): SVG Hexagram + Classical Texts */}
              <div className="lg:col-span-5">
                <HexagramClassicalPanel
                  state={hexagramState}
                  coinValues={activeCoins}
                  primaryFull={primaryFull}
                  changedFull={changedFull}
                />
              </div>

              {/* RIGHT COLUMN (7/12): Question Box + Qwen Streaming Interpretation + RAG Citations */}
              <div className="space-y-5 lg:col-span-7">
                <div className="oriental-card-gold p-5 md:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="seal-stamp size-8 text-sm">論</span>
                      <div>
                        <h2 className="m-0 font-heading text-lg font-bold text-foreground">
                          Không Gian Luận Giải AI & Cổ Thư
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                          Mô hình cục bộ <strong className="text-foreground">{selectedModel}</strong>{' '}
                          kết hợp truy xuất RAG song ngữ Trung–Việt
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Question Editor for immediate or follow-up inquiry */}
                  <div className="rounded-xl border border-border bg-card-soft/45 p-3.5">
                    <label
                      htmlFor="interpret-question-box"
                      className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                    >
                      Câu hỏi vấn đạo (có thể điều chỉnh để luận sâu khía cạnh khác của quẻ):
                    </label>
                    <Textarea
                      id="interpret-question-box"
                      rows={2}
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      className="rounded-lg bg-background text-sm"
                    />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {hexagramState.primaryInfo.name}
                        {hexagramState.movingLines.length > 0
                          ? ` (Động hào ${hexagramState.movingLines.join(', ')}) → ${hexagramState.changedInfo.name}`
                          : ' (Quẻ tĩnh)'}
                      </span>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="m-0 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
                          <input
                            type="checkbox"
                            checked={enableThinking}
                            onChange={(e) => setEnableThinking(e.target.checked)}
                            className="size-3.5 rounded accent-[var(--gold)]"
                          />
                          <span>Suy luận sâu (&lt;think&gt;)</span>
                        </label>

                        {streamStatus === 'streaming' ? (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleStopStream}
                            className="h-9 rounded-lg px-4 text-xs font-semibold"
                          >
                            <Square className="mr-1.5 size-3.5" />
                            Dừng Luận Giải
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={handleStartStreamingInterpret}
                            className="h-9 rounded-lg bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
                          >
                            <Send className="mr-1.5 size-3.5" />
                            {streamStatus === 'done'
                              ? 'Luận Giải Lại Câu Hỏi Này'
                              : 'Khởi Sự Luận Giải AI'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Idle Prompt State */}
                  {streamStatus === 'idle' && (
                    <div className="mt-5 rounded-xl border border-dashed border-border-gold/60 bg-background/50 p-6 text-center">
                      <p className="m-0 font-heading text-base font-semibold text-foreground">
                        Sẵn sàng đối chiếu Kinh Văn & Luận Giải
                      </p>
                      <p className="mx-auto mt-1.5 mb-0 max-w-[460px] text-xs leading-relaxed text-muted-foreground">
                        Nhấn <strong>“Khởi Sự Luận Giải AI”</strong> để truy xuất các điển tịch tương
                        ứng từ Tứ Thư, Kinh Thi, Sở Từ và khởi chạy phân tích 4 phần trực tiếp từ{' '}
                        <code>{selectedModel}</code>.
                      </p>
                    </div>
                  )}

                  {/* Qwen3 <think>...</think> Collapsible Block */}
                  {(thinkingText || isThinkingActive) && (
                    <div className="mt-5">
                      <ThinkingAccordion
                        thinkingText={thinkingText}
                        isThinkingActive={isThinkingActive}
                      />
                    </div>
                  )}

                  {/* Streaming / Completed Markdown Interpretation */}
                  {(markdownAnswer || (streamStatus === 'streaming' && !isThinkingActive)) && (
                    <div className="mt-5 rounded-xl border border-border bg-background/70 p-5 md:p-6">
                      <MarkdownRenderer
                        content={markdownAnswer}
                        streaming={streamStatus === 'streaming'}
                      />

                      {streamStatus === 'done' && streamDurationMs !== undefined && (
                        <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-[0.72rem] text-muted-foreground">
                          <span>Hoàn tất luận giải bởi {selectedModel}</span>
                          <span>{(streamDurationMs / 1000).toFixed(1)}s · Đã lưu vào Nhật ký</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Graceful Resilience Fallback when Ollama is Offline */}
                  {streamStatus === 'error' && streamError && (
                    <div className="mt-5 space-y-3 rounded-xl border border-amber-500/40 bg-card-soft p-4 text-sm">
                      <div className="font-semibold text-foreground">
                        Chưa thể kết nối luồng AI cục bộ
                      </div>
                      <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                        {streamError.message}
                      </p>
                      {streamError.guideLine && (
                        <div className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-gold-soft">
                          {streamError.guideLine}
                        </div>
                      )}
                      {localSynthesis && (
                        <div className="border-t border-border pt-3 text-xs leading-relaxed text-foreground/90">
                          <strong>Tóm lược nhanh theo luật Dịch học truyền thống: </strong>
                          {localSynthesis.overview} {localSynthesis.primaryHexagramSummary}{' '}
                          {localSynthesis.movingLinesSummary} {localSynthesis.changedHexagramSummary}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* RAG Classical Citations Accordion */}
                <ClassicalCitationsPanel citations={citations} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KinhDichPage;
