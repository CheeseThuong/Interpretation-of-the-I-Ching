import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  RotateCcw,
  Scale,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import type { CastingMetadata, LineType, ManualHexagramState } from '../types';
import type {
  InterpretHexagramPayload,
  OllamaHealthResponse,
  RagCitation,
} from '../types/rag';
import { computeManualHexagramState } from '../utils/hexagram';
import { computeDivinationCalendar } from '../utils/lunarCalendar';
import {
  buildAlgorithmicMarkdownReading,
  computeFullAlgorithmicAnalysis,
} from '../utils/ichingDeterministic';
import { getHexagramFull, HEXAGRAMS_FULL } from '../data/hexagramsFull';
import { coinLineOptions } from '../data/shared';
import { heavenlyStems } from '../data/canchi';
import { synthesizeKinhDichReading } from '../lib/readings/synthesis';
import { saveReadingToLocalMemory } from '../lib/memory/localReadingMemory';
import {
  ICHING_OLLAMA_SYSTEM_PROMPT,
  buildInterpretUserPrompt,
} from '../lib/ai/ichingPrompt';
import { getCloudAiRequestHeaders } from '../lib/ai/clientCloudSettings';
import { sanitizeAiDisplayMarkdown } from '../lib/ai/outputSanitizer';
import {
  buildAiCacheKey,
  saveCachedAiReading,
} from '../lib/storage/deviceCache';
import { localAiManager } from '../lib/local-ai';
import { localRagEngine } from '../lib/rag-local/localRagEngine';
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
import { BorderBeam } from './ui/BorderBeam';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';
import '../styles/kinh-dich-vip.css';

type EntryTab = 'auto' | 'manual' | 'compendium';

const TOPICS = [
  'Sự nghiệp & Công danh',
  'Tài chính & Mua sắm tài sản',
  'Tình duyên & Gia đạo',
  'Học vấn & Hợp đồng',
  'Nhân sự & Hợp tác',
  'Quyết định cá nhân',
  'Tu dưỡng & Bình an nội tâm',
];

const QUICK_QUESTIONS = [
  'Tôi có nên chuyển sang công việc mới trong giai đoạn này không?',
  'Tôi có nên mua xe / tài sản lớn vào thời điểm hiện tại không?',
  'Mối quan hệ này nên chủ động tiến thêm hay giữ khoảng lặng quan sát?',
];

const DEFAULT_MANUAL_COINS = [7, 7, 7, 7, 7, 7];
const DISPLAY_ORDER = [5, 4, 3, 2, 1, 0]; // Hào 6 (trên) → Hào 1 (dưới)

interface KinhDichPageProps {
  defaultMode?: 'casting' | 'manual' | 'ai-reading';
  onModeChange?: (mode: 'casting' | 'manual' | 'ai-reading') => void;
}

const KinhDichPage: React.FC<KinhDichPageProps> = ({ defaultMode, onModeChange }) => {
  const initialCalendar = useMemo(() => computeDivinationCalendar(new Date()), []);

  const [entryTab, setEntryTab] = useState<EntryTab>(
    defaultMode === 'manual' ? 'manual' : defaultMode === 'ai-reading' ? 'compendium' : 'auto',
  );

  // Form state (auto-initialized from real astronomical Can Chi date!)
  const [topic, setTopic] = useState(TOPICS[0]);
  const [question, setQuestion] = useState('');
  const [notes, setNotes] = useState('');
  const [dayStem, setDayStem] = useState(initialCalendar.dayStem);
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

  // Browser-Local AI & IndexedDB RAG Status (Zero Remote/Localhost HTTP calls)
  const [health, setHealth] = useState<OllamaHealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState('algorithmic-rag');

  // Streaming Interpretation State
  const [enableThinking, setEnableThinking] = useState(false);
  const [activeEngineLabel, setActiveEngineLabel] = useState<string>('');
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
  const inFlightRef = useRef(false);

  const resolveSystemHealth = useCallback(async (): Promise<{
    snapshot: OllamaHealthResponse;
  }> => {
    try {
      await localRagEngine.ensureInitialized();
    } catch {
      // Offline with cached packs
    }
    const ragStats = localRagEngine.getSummaryStats();

    try {
      const resp = await fetch('/api/ai/health', {
        headers: getCloudAiRequestHeaders(),
      });
      if (resp.ok) {
        const data = (await resp.json()) as OllamaHealthResponse;
        return {
          snapshot: {
            ...data,
            ragIndex: {
              ready: ragStats.ready || data.ragIndex?.ready,
              chunkCount: Math.max(ragStats.totalIndexedChunks, data.ragIndex?.chunkCount || 0),
              hasVectors: Boolean(data.ragIndex?.hasVectors),
            },
          },
        };
      }
    } catch {
      // Fall through to local status
    }

    const aiState = localAiManager.getState();
    const isLocalReady = aiState.status === 'ready' && Boolean(aiState.loadedModelId);

    return {
      snapshot: {
        online: isLocalReady,
        mode: 'algorithmic-rag',
        baseUrl: 'browser://webgpu-local',
        configuredChatModel: isLocalReady ? (aiState.loadedModelId as string) : 'qwen/qwen3-32b',
        configuredEmbedModel: 'lexical-only-local',
        numCtx: 4096,
        models: isLocalReady
          ? [{ name: aiState.loadedModelId as string, size: 0, isEmbedding: false }]
          : [],
        chatModels: isLocalReady ? [aiState.loadedModelId as string] : [],
        embedModels: [],
        hasConfiguredChatModel: isLocalReady,
        hasConfiguredEmbedModel: false,
        ragIndex: {
          ready: ragStats.ready,
          chunkCount: ragStats.totalIndexedChunks,
          hasVectors: false,
        },
      },
    };
  }, []);

  const applyResolvedHealth = useCallback((res: { snapshot: OllamaHealthResponse }) => {
    setHealth(res.snapshot);
    setSelectedModel(res.snapshot.configuredChatModel);
    setHealthLoading(false);
  }, []);

  const checkOllamaHealth = useCallback(async () => {
    setHealthLoading(true);
    const result = await resolveSystemHealth();
    applyResolvedHealth(result);
  }, [resolveSystemHealth, applyResolvedHealth]);

  useEffect(() => {
    let active = true;
    void resolveSystemHealth().then((result) => {
      if (active) applyResolvedHealth(result);
    });
    return () => {
      active = false;
    };
  }, [resolveSystemHealth, applyResolvedHealth]);

  const buildCurrentMetadata = (qText: string): CastingMetadata => {
    const now = new Date();
    const cal = computeDivinationCalendar(now);
    return {
      question: qText.trim() || 'Xin quẻ soi sáng phương hướng ứng xử hiện tại',
      topic,
      notes: notes.trim() || undefined,
      gregorianDate: now.toLocaleDateString('vi-VN'),
      localTime: now.toLocaleTimeString('vi-VN'),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      manualOverride: dayStem !== cal.dayStem,
      dayCanChi: cal.dayCanChi,
      hourCanChi: cal.hourCanChi,
      monthBranch: cal.monthCanChi,
      solarTerm: cal.solarTermHint,
      voidBranch: cal.voidBranches.join(' - '),
    };
  };

  const resetInterpretationStream = () => {
    abortRef.current?.abort();
    inFlightRef.current = false;
    setStreamStatus('idle');
    setThinkingText('');
    setIsThinkingActive(false);
    setMarkdownAnswer('');
    setCitations([]);
    setStreamError(null);
    setStreamDurationMs(undefined);
    setActiveEngineLabel('');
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
    const sum = f1 + f2 + f3;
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
    }, 1100);
  };

  const tossAllSixImmediately = () => {
    if (isFlipping) return;
    const tossFace = () => (Math.random() < 0.5 ? 2 : 3);
    const coins = Array.from({ length: 6 }, () => tossFace() + tossFace() + tossFace());
    setAutoCoins(coins);
    finalizeHexagramWithCoins(coins);
  };

  const handleManualSubmit = () => {
    finalizeHexagramWithCoins(manualCoins);
  };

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

  const buildPayload = useCallback(
    (effectiveQuestion: string, updatedMeta: CastingMetadata): InterpretHexagramPayload | null => {
      if (!hexagramState) return null;
      const movingTexts = (primaryFull?.lines ?? [])
        .filter((l) => hexagramState.movingLines.includes(l.lineNo))
        .map((l) => ({
          lineNo: l.lineNo,
          originalText: l.originalText,
          translationVi: l.translationVi,
          modernAdvice: l.modernAdvice,
        }));

      return {
        question: effectiveQuestion,
        topic,
        notes: notes.trim() || undefined,
        model: selectedModel,
        enableThinking,
        dayStem,
        dayCanChi: initialCalendar.dayCanChi,
        monthCanChi: initialCalendar.monthCanChi,
        monthElement: initialCalendar.monthElement,
        voidBranches: initialCalendar.voidBranches,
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
    },
    [
      hexagramState,
      primaryFull,
      changedFull,
      topic,
      notes,
      selectedModel,
      enableThinking,
      dayStem,
      initialCalendar,
    ],
  );

  // Live Algorithmic Insight (Chu Hy 0..6 rule + Dụng Thần + Thế-Ứng + Không Vong)
  const algoPreview = useMemo(() => {
    if (!hexagramState) return null;
    const effectiveQ = question.trim() || metadata?.question || QUICK_QUESTIONS[0];
    const dummyMeta = metadata ?? buildCurrentMetadata(effectiveQ);
    const p = buildPayload(effectiveQ, dummyMeta);
    if (!p) return null;
    return computeFullAlgorithmicAnalysis({
      payload: p,
      monthElement: initialCalendar.monthElement,
      voidBranches: initialCalendar.voidBranches,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hexagramState, question, metadata, buildPayload, initialCalendar]);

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

  // Trigger Streaming Interpretation (100% Browser-Local RAG + Optional WebGPU Local Qwen)
  const handleStartStreamingInterpret = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!hexagramState || inFlightRef.current) return;
    inFlightRef.current = true;

    const effectiveQuestion = question.trim() || metadata?.question || QUICK_QUESTIONS[0];
    const updatedMeta = buildCurrentMetadata(effectiveQuestion);
    setMetadata(updatedMeta);

    const payload = buildPayload(effectiveQuestion, updatedMeta);
    if (!payload) {
      inFlightRef.current = false;
      return;
    }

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
    setActiveEngineLabel('');

    let accumulatedAnswer = '';
    let accumulatedThinking = '';
    let rafPending = false;

    const scheduleFlush = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        setMarkdownAnswer(accumulatedAnswer);
        if (accumulatedThinking) setThinkingText(accumulatedThinking);
      });
    };

    try {
      const startedAt = performance.now();

      // 1. Browser-Local IndexedDB RAG retrieval (Zero HTTP API)
      await localRagEngine.ensureInitialized();
      const [ichingRes, classicalRes] = await Promise.all([
        localRagEngine.search({
          query: `${payload.primaryHexagram.name} ${payload.primaryHexagram.chineseName || ''} ${payload.changedHexagram?.name || ''}`,
          module: 'iching',
          evidenceRole: 'DIRECT_RULE_SOURCE',
          pageSize: 4,
        }),
        localRagEngine.search({
          query: `${effectiveQuestion} ${topic} quân tử thời vận`,
          module: 'philosophy',
          pageSize: 4,
        }),
      ]);

      const ichingCitations = ichingRes.items.slice(0, 3);
      const classicalCitations = classicalRes.items.slice(0, 3);
      const combinedCitations = [...ichingCitations, ...classicalCitations];
      setCitations(combinedCitations);

      // 2. Deterministic Chu Hy 0..6 Moving-Line + Lục Hào Dụng Thần Analysis
      const algoAnalysis = computeFullAlgorithmicAnalysis({
        payload,
        monthElement: payload.monthElement,
        voidBranches: payload.voidBranches,
      });

      const aiState = localAiManager.getState();

      // 3. Stream live AI via /api/ai/interpret (Cloud Qwen primary / Ollama fallback), or Local Qwen WebGPU
      let liveSucceeded = false;
      try {
        const resp = await fetch('/api/ai/interpret', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getCloudAiRequestHeaders(),
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (resp.ok && resp.body) {
          setActiveEngineLabel('Chu Dịch AI Chuyên Sâu');
          const reader = resp.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let eventName = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const chunks = buffer.split('\n\n');
            buffer = chunks.pop() || '';
            for (const block of chunks) {
              const lines = block.split('\n');
              eventName = '';
              let dataStr = '';
              for (const ln of lines) {
                if (ln.startsWith('event:')) eventName = ln.slice(6).trim();
                else if (ln.startsWith('data:')) dataStr += ln.slice(5).trim();
              }
              if (!dataStr) continue;
              try {
                const parsed = JSON.parse(dataStr) as Record<string, unknown>;
                const evType = typeof parsed.type === 'string' ? parsed.type : eventName;
                if (evType === 'citations' && Array.isArray(parsed.citations)) {
                  const serverCits = parsed.citations as RagCitation[];
                  if (serverCits.length > 0) setCitations(serverCits);
                } else if (evType === 'thinking' && typeof parsed.delta === 'string') {
                  if (enableThinking) {
                    setIsThinkingActive(true);
                    accumulatedThinking += parsed.delta;
                    scheduleFlush();
                  }
                } else if (evType === 'delta' && typeof parsed.delta === 'string') {
                  setIsThinkingActive(false);
                  accumulatedAnswer += parsed.delta;
                  scheduleFlush();
                } else if (evType === 'final' && typeof parsed.content === 'string') {
                  accumulatedAnswer = sanitizeAiDisplayMarkdown(parsed.content);
                } else if (evType === 'meta' && typeof parsed.model === 'string') {
                  setActiveEngineLabel(`Qwen AI (${parsed.model})`);
                } else if (evType === 'done') {
                  if (typeof parsed.model === 'string') {
                    setActiveEngineLabel(`Qwen AI (${parsed.model})`);
                  }
                  if (typeof parsed.totalDurationMs === 'number') {
                    setStreamDurationMs(parsed.totalDurationMs);
                  }
                } else if (evType === 'error' && typeof parsed.message === 'string') {
                  throw new Error(parsed.message);
                }
              } catch (parseErr) {
                if (eventName === 'error' || (parseErr instanceof Error && parseErr.message && !parseErr.message.includes('JSON'))) {
                  throw parseErr;
                }
              }
            }
          }

          accumulatedAnswer = sanitizeAiDisplayMarkdown(accumulatedAnswer);
          if (accumulatedAnswer.trim()) {
            setThinkingText(accumulatedThinking);
            setMarkdownAnswer(accumulatedAnswer);
            setIsThinkingActive(false);
            setStreamDurationMs((prev) => prev ?? Math.round(performance.now() - startedAt));
            setStreamStatus('done');
            liveSucceeded = true;
          }
        }
      } catch (apiErr) {
        if (controller.signal.aborted) throw apiErr;
        // Try local WebGPU Qwen before surfacing error
        if (aiState.activeProfile !== 'rule_only' && aiState.status === 'ready' && aiState.loadedModelId) {
          setActiveEngineLabel(`Qwen trên thiết bị (${aiState.loadedModelId})`);
          const userPrompt = buildInterpretUserPrompt(
            payload,
            ichingCitations,
            classicalCitations,
            algoAnalysis,
          );
          const res = await localAiManager.streamGenerate({
            systemPrompt: ICHING_OLLAMA_SYSTEM_PROMPT,
            userPrompt: userPrompt.slice(0, 6200),
            temperature: 0.45,
            maxTokens: 1600,
            signal: controller.signal,
            onThinkingDelta: (d) => {
              if (!enableThinking) return;
              setIsThinkingActive(true);
              accumulatedThinking += d;
              scheduleFlush();
            },
            onDraftDelta: (d) => {
              setIsThinkingActive(false);
              accumulatedAnswer += d;
              scheduleFlush();
            },
          });
          accumulatedAnswer = sanitizeAiDisplayMarkdown(res.content);
          setThinkingText(accumulatedThinking);
          setMarkdownAnswer(accumulatedAnswer);
          setIsThinkingActive(false);
          setStreamDurationMs(res.totalDurationMs);
          setStreamStatus('done');
          liveSucceeded = true;
        } else {
          throw apiErr;
        }
      }

      if (!liveSucceeded) {
        setActiveEngineLabel('Chu Dịch Bản Nghĩa (Ngoại tuyến)');
        accumulatedAnswer = sanitizeAiDisplayMarkdown(
          buildAlgorithmicMarkdownReading(payload, algoAnalysis, classicalCitations),
        );
        setMarkdownAnswer(accumulatedAnswer);
        setIsThinkingActive(false);
        setStreamDurationMs(Math.round(performance.now() - startedAt));
        setStreamStatus('done');
      }

      if (accumulatedAnswer.trim()) {
        const hexScope = `${hexagramState.primaryInfo.no}-${hexagramState.changedInfo.no}`;
        const subKey = effectiveQuestion.slice(0, 48);
        void saveCachedAiReading({
          cacheKey: buildAiCacheKey({
            scopeId: hexScope,
            module: 'iching',
            subKey,
          }),
          module: 'iching',
          subKey,
          title: `Kinh Dịch: ${hexagramState.primaryInfo.name} → ${hexagramState.changedInfo.name}`,
          content: accumulatedAnswer,
        });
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
      setIsThinkingActive(false);
      if (controller.signal.aborted) {
        setStreamStatus(accumulatedAnswer ? 'done' : 'idle');
      } else {
        setStreamError({
          message:
            err instanceof Error
              ? err.message
              : 'Mất kết nối tạm thời khi đang nhận luồng luận giải.',
          guideLine: 'Mở Trung tâm Local AI để kiểm tra WebGPU hoặc dùng chế độ Thuật toán Chu Dịch Offline.',
        });
        setStreamStatus(accumulatedAnswer ? 'done' : 'error');
      }
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleStopStream = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    abortRef.current?.abort();
  };

  const handleReset = () => {
    resetInterpretationStream();
    setHexagramState(null);
    setMetadata(null);
    setAutoCoins([]);
    setActiveCoins(undefined);
  };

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
      <div className="kd-zen-inner mx-auto w-[min(var(--container),calc(100%-32px))] py-8 md:py-10">
        {/* Workspace Header + Compact AI Status Bar */}
        <div className="mb-7 flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-1.5 inline-flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.16em] text-gold-soft uppercase">
              <span className="seal-stamp size-5 text-[0.65rem]">卜</span>
              <span>
                Tứ Trụ Hôm Nay: Năm {initialCalendar.yearCanChi} · Tháng {initialCalendar.monthCanChi} · Ngày{' '}
                {initialCalendar.dayCanChi} (Tuần Không: {initialCalendar.voidBranches.join('-')})
              </span>
            </div>
            <h1 className="m-0 font-heading text-2xl font-bold text-foreground md:text-3xl">
              Lập Quẻ Kinh Dịch & Đối Chiếu Cổ Thư
            </h1>
          </div>

          <div className="w-full lg:max-w-[520px]">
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
          <div className="mx-auto max-w-[1040px] space-y-6">
            {/* Step 1: Question & Context Card + Ritual Illustration */}
            <div className="oriental-card overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-[1.28fr_0.72fr]">
                <div className="p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="m-0 font-heading text-lg font-bold text-foreground">
                      1. Định Tâm & Khởi Ý Niệm Câu Hỏi
                    </h2>
                    <span className="text-xs text-muted-foreground">
                      Nhất sự nhất chiếm — Mỗi quẻ soi rõ một việc
                    </span>
                  </div>

                  <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="kd-topic">Lĩnh vực cần soi chiếu (xác định Dụng Thần)</label>
                      <select
                        id="kd-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="h-11 rounded-xl border border-input bg-background pl-3 pr-9 text-sm"
                      >
                        {TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="kd-stem">
                        Thiên can ngày gieo (tự động: {initialCalendar.dayCanChi})
                      </label>
                      <select
                        id="kd-stem"
                        value={dayStem}
                        onChange={(e) => setDayStem(e.target.value)}
                        className="h-11 rounded-xl border border-input bg-background pl-3 pr-9 text-sm"
                      >
                        {heavenlyStems.map((s) => (
                          <option key={s.name} value={s.name}>
                            Can ngày {s.name} ({s.element} · {s.polarity})
                            {s.name === initialCalendar.dayStem ? ' — Hôm nay' : ''}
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
                      placeholder="Ví dụ: Tôi có nên mua xe mới vào thời điểm này không?"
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
                      placeholder="Ngân sách hiện có, thời hạn cần quyết hoặc điều bạn đang phân vân..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="h-10 rounded-xl bg-background text-sm"
                    />
                  </div>
                </div>

                {/* Ritual Desk Illustration Side Panel */}
                <div className="relative hidden border-l border-border bg-card-soft/50 lg:flex lg:flex-col lg:justify-between">
                  <img
                    src="/images/demo/casting-coins-antique.jpg"
                    width={1280}
                    height={912}
                    loading="lazy"
                    decoding="async"
                    alt="Ba đồng xu đồng cổ lỗ vuông Trung Hoa dùng gieo quẻ Lục Hào (CC0 — Wikimedia Commons)"
                    className="h-full w-full object-cover object-center dark:brightness-90"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/35 to-transparent p-4 text-xs leading-relaxed text-[#F9F6F0]">
                    <p className="m-0 font-cjk text-sm font-semibold text-[#E5C98B]">
                      至誠之道，可以前知 · Chí thành như thần
                    </p>
                    <p className="mt-0.5 mb-0 opacity-90">
                      Tĩnh tâm định ý trước khi gieo ba đồng xu để khí cảm ứng thông suốt sáu hào.
                    </p>
                  </div>
                </div>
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
                        type="button"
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
                        type="button"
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
                      type="button"
                      size="lg"
                      onClick={handleManualSubmit}
                      className="mt-3 h-11 w-full rounded-xl bg-foreground text-sm font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
                    >
                      An Quẻ Lục Hào & Xem Kinh Văn
                    </Button>
                  </div>

                  {/* Live SVG Preview */}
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
                            <p className="m-0 text-xs font-medium text-cinnabar-text">
                              Biến sang: {preview.changedInfo.name}
                            </p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB C: 64 Hexagrams Compendium */}
              {entryTab === 'compendium' && (
                <div>
                  <p className="mt-0 mb-3 text-xs text-muted-foreground">
                    Chọn bất kỳ quẻ nào trong 64 quẻ Chu Dịch để đọc nguyên văn Thoán từ, Đại Tượng
                    truyện, 6 Hào từ và vấn đạo:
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
            {/* Action & Calendar Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-md bg-card-soft px-2.5 py-1 font-semibold text-foreground">
                  {metadata?.topic}
                </span>
                <span>· Lập lúc {metadata?.localTime} ({metadata?.gregorianDate})</span>
                <span>· Ngày {initialCalendar.dayCanChi}</span>
                <span className="rounded border border-border px-2 py-0.5 text-[0.7rem]">
                  Tuần Không: {initialCalendar.voidBranches.join(' - ')}
                </span>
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

              {/* RIGHT COLUMN (7/12): Algorithmic Lục Hào Card + AI Streaming + RAG Citations */}
              <div className="space-y-5 lg:col-span-7">
                {/* Algorithmic Chu Hy & Dụng Thần Insight Box */}
                {algoPreview && (
                  <div className="oriental-card p-5">
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-border pb-2.5">
                      <div className="flex items-center gap-2">
                        <Scale className="size-4 text-gold-soft" />
                        <h3 className="m-0 font-heading text-sm font-bold text-foreground">
                          Định Trục Thuật Toán: Chu Dịch Bản Nghĩa & Dụng Thần Lục Hào
                        </h3>
                      </div>
                      <span className="rounded-md border border-border-gold bg-card-soft px-2 py-0.5 text-[0.68rem] font-semibold text-gold-soft">
                        Dụng Thần: {algoPreview.dungThan.dungThan}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                      <p className="m-0">
                        <strong className="text-foreground">{algoPreview.chuHy.ruleTitle}: </strong>
                        {algoPreview.chuHy.ruleExplanation}
                      </p>
                      <p className="m-0">
                        <strong className="text-foreground">Trục Thế – Ứng & Lệnh Tháng ({initialCalendar.monthElement}): </strong>
                        {algoPreview.dungThan.theLineSummary} {algoPreview.dungThan.theUngRelation}
                      </p>
                    </div>
                  </div>
                )}

                {/* AI & RAG Streaming Card */}
                <div className="oriental-card-gold relative overflow-hidden p-5 md:p-6">
                  <BorderBeam active={streamStatus === 'streaming'} />
                  <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="seal-stamp size-8 text-sm">論</span>
                      <div>
                        <h2 className="m-0 font-heading text-lg font-bold text-foreground">
                          Không Gian Luận Giải Chuyên Sâu & Cổ Thư
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                          Kết hợp định trục Dụng Thần Lục Hào, mô hình{' '}
                          <strong className="text-foreground">{selectedModel}</strong> và kho trích dẫn RAG song ngữ
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Question Editor */}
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
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={handleStopStream}
                            className="h-9 rounded-lg px-4 text-xs font-semibold"
                          >
                            <Square className="mr-1.5 size-3.5" />
                            Dừng tạo
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={(e) => handleStartStreamingInterpret(e)}
                            className="h-9 rounded-lg bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
                          >
                            <Send className="mr-1.5 size-3.5" />
                            {streamStatus === 'done'
                              ? 'Luận giải lại'
                              : streamStatus === 'error'
                                ? 'Thử lại'
                                : 'Luận giải bằng AI'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Idle Prompt State */}
                  {streamStatus === 'idle' && (
                    <div className="mt-5 rounded-xl border border-dashed border-border-gold/60 bg-background/50 p-6 text-center">
                      <p className="m-0 font-heading text-base font-semibold text-foreground">
                        Sẵn sàng đối chiếu Kinh Văn & Luận Giải 4 Phần
                      </p>
                      <p className="mx-auto mt-1.5 mb-0 max-w-[480px] text-xs leading-relaxed text-muted-foreground">
                        Nhấn <strong>“Luận giải bằng AI”</strong> để hệ thống truy xuất điển tịch
                        từ Tứ Thư · Kinh Thi · Sở Từ và phân tích chi tiết theo câu hỏi của bạn.
                      </p>
                    </div>
                  )}

                  {/* Controlled Error / Retry Banner */}
                  {streamStatus === 'error' && streamError && (
                    <div className="mt-5 space-y-2.5 rounded-xl border border-cinnabar/40 bg-cinnabar-soft p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-cinnabar-text">
                          Luồng AI tạm thời gián đoạn
                        </span>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={(e) => handleStartStreamingInterpret(e)}
                          className="border-cinnabar/40 text-foreground hover:bg-background"
                        >
                          <RotateCcw className="mr-1 size-3" />
                          Thử lại
                        </Button>
                      </div>
                      <p className="m-0 leading-relaxed text-foreground/90">{streamError.message}</p>
                      {streamError.guideLine && (
                        <div className="rounded-lg border border-border bg-background/80 px-3 py-1.5 font-mono text-[0.7rem] text-muted-foreground">
                          {streamError.guideLine}
                        </div>
                      )}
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

                  {/* First-Token Connecting Skeleton (prevents layout jump before stream arrives) */}
                  {streamStatus === 'streaming' && !markdownAnswer && !thinkingText && !isThinkingActive && (
                    <div className="mt-5 space-y-2.5 rounded-xl border border-border bg-background/60 p-5">
                      <div className="flex items-center gap-2 text-xs font-medium text-gold-soft">
                        <Sparkles className="size-3.5 animate-spin motion-reduce:animate-none" />
                        <span>Đang khởi tạo luồng Qwen &amp; đối chiếu điển tịch RAG...</span>
                      </div>
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-5/6" />
                    </div>
                  )}

                  {/* Streaming / Completed Markdown Interpretation */}
                  {(markdownAnswer || (streamStatus === 'streaming' && !isThinkingActive && Boolean(thinkingText))) && (
                    <div className="mt-5 rounded-xl border border-border bg-background/75 p-5 md:p-6">
                      <MarkdownRenderer
                        content={markdownAnswer}
                        streaming={streamStatus === 'streaming'}
                      />

                      {streamStatus === 'done' && (
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[0.72rem] text-muted-foreground">
                          <span>
                            Nguồn luận giải: <strong className="text-foreground">{activeEngineLabel || selectedModel}</strong>
                          </span>
                          <span>
                            {streamDurationMs !== undefined
                              ? `${(streamDurationMs / 1000).toFixed(1)}s · `
                              : ''}
                            Đã lưu vào Nhật ký chiêm nghiệm
                          </span>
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
