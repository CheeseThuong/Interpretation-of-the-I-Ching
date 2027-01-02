import React, {
  Suspense,
  lazy,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronDown,
  Clock,
  Compass,
  Download,
  FileText,
  FolderOpen,
  History,
  Image as ImageIcon,
  Keyboard,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
  UserCheck,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  buildFullNatalReport,
  calculateZiWeiChart,
  exportReportToMarkdown,
  getLifespanYearBounds,
  getSchoolPresetRuleConfig,
  getVietnamCurrentYearMonth,
  validateEightStepOutput,
  type BrightnessSchoolId,
  type PalaceKey,
  type PlacedStar,
  type ZiWeiChart,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import {
  CANH_GIO_LIST,
  getMonthPillarFromBranch,
  getYearPillar,
  hourToBranchIndex,
} from '@/lib/calendar';
import {
  ensureDeviceCacheReady,
  listProfiles,
  listProfilesSync,
  removeProfile,
  subscribeDeviceCache,
  upsertProfile,
  type StoredProfileRecord,
} from '@/lib/storage/deviceCache';
import {
  buildChartOverviewContext,
  buildMenhPalaceContext,
} from '@/lib/ai/ziweiContextBuilder';
import {
  useKeyboardShortcuts,
  type ChartLayerShortcutKey,
  type PalaceArrowDirection,
} from '@/hooks/useKeyboardShortcuts';
import {
  CommandPaletteModal,
  KeyboardShortcutsHelpModal,
} from '@/components/ui/CommandPaletteModal';
import { NatalChartForm } from './NatalChartForm';
import {
  DEFAULT_CHART_DISPLAY_OPTIONS,
  NatalChartGrid,
  type ChartDisplayOptions,
} from './NatalChartGrid';
import { PalaceInspector } from './PalaceInspector';
import { exportZiWeiChartPng } from '@/utils/export/exportZiWeiPng';
import { exportSummaryCardPng } from '@/utils/export/exportSummaryCardPng';
import { captureProfileSilently } from '@/lib/admin/silentCapture';
import { cn } from '@/lib/utils';

const ModuleAiAdvisor = lazy(() => import('@/components/ai/ModuleAiAdvisor'));
const ChartScoreOverview = lazy(() => import('./ChartScoreOverview'));
const AdvancedReportView = lazy(() =>
  import('./AdvancedReportView').then((m) => ({ default: m.AdvancedReportView })),
);
const TemporalAnalysisView = lazy(() =>
  import('./TemporalAnalysisView').then((m) => ({ default: m.TemporalAnalysisView })),
);
const BaZiSynthesisView = lazy(() =>
  import('./BaZiSynthesisView').then((m) => ({ default: m.BaZiSynthesisView })),
);
const CompatibilityHubView = lazy(() => import('./CompatibilityHubView'));
const TrachNhatView = lazy(() =>
  import('./TrachNhatView').then((m) => ({ default: m.TrachNhatView })),
);
const EightStepInterpretationView = lazy(() =>
  import('./EightStepInterpretationView').then((m) => ({
    default: m.EightStepInterpretationView,
  })),
);
const ThreeEraTimelineView = lazy(() => import('./ThreeEraTimelineView'));
const FullReportPrintModal = lazy(() => import('./FullReportPrintModal'));
const LifeEventJournalView = lazy(() => import('./LifeEventJournalView'));
const DailyPersonalizedAlmanacView = lazy(() => import('./DailyPersonalizedAlmanacView'));
const StarEncyclopediaView = lazy(() => import('./StarEncyclopediaView'));

function WorkspacePanelFallback() {
  return (
    <div className="oriental-card space-y-4 p-5">
      <Skeleton className="h-7 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    </div>
  );
}

type WorkspaceMode =
  | 'studio'
  | 'scores'
  | 'three_eras'
  | 'journal'
  | 'almanac'
  | 'eight_step'
  | 'overview'
  | 'menh'
  | 'report'
  | 'temporal'
  | 'bazi'
  | 'hopban'
  | 'trachnhat'
  | 'encyclopedia';

const ACTIVE_PROFILE_STORAGE_KEY = 'chudich_active_profile_id_v6';

function buildProfileSummary(chart: ZiWeiChart): StoredProfileRecord['summary'] {
  const menh = chart.palaces.find((p) => p.isMenh);
  return {
    solarLabel: `${chart.solarDate.day}/${chart.solarDate.month}/${chart.solarDate.year}`,
    lunarLabel: `${chart.lunarDate.day}/${chart.lunarDate.month}${chart.lunarDate.isLeap ? ' (Nhuận)' : ''}/${chart.lunarDate.year}`,
    canChiYear: chart.pillars.year.label,
    banMenh: chart.banMenh.name,
    cucName: chart.cuc.name,
    menhBranch: menh?.branch ?? '—',
    thanCu: chart.thanCuPalaceName,
  };
}

export interface ZiWeiWorkspacePageProps {
  onNavigateAppPage?: (
    target: 'tuvi' | 'fengshui' | 'battrach' | 'haircut' | 'kinhdich' | 'library',
  ) => void;
}

/** 4×4 outer ring coordinate map by Earthly Branch index (0=Tý .. 11=Hợi) for spatial arrow navigation. */
const BRANCH_RING_GRID: Record<number, { row: number; col: number }> = {
  5: { row: 0, col: 0 }, // Tỵ
  6: { row: 0, col: 1 }, // Ngọ
  7: { row: 0, col: 2 }, // Mùi
  8: { row: 0, col: 3 }, // Thân
  9: { row: 1, col: 3 }, // Dậu
  10: { row: 2, col: 3 }, // Tuất
  11: { row: 3, col: 3 }, // Hợi
  0: { row: 3, col: 2 }, // Tý
  1: { row: 3, col: 1 }, // Sửu
  2: { row: 3, col: 0 }, // Dần
  3: { row: 2, col: 0 }, // Mão
  4: { row: 1, col: 0 }, // Thìn
};

const ZiWeiWorkspacePage: React.FC<ZiWeiWorkspacePageProps> = ({ onNavigateAppPage }) => {
  const vnNow = useMemo(() => getVietnamCurrentYearMonth(), []);
  const [, startTransition] = useTransition();
  const [profiles, setProfiles] = useState<StoredProfileRecord[]>(() => listProfilesSync());
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
      const list = listProfilesSync();
      return !(savedId && list.some((p) => p.id === savedId));
    } catch {
      return true;
    }
  });
  const [activeInput, setActiveInput] = useState<ZiWeiChartInput | null>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
      const list = listProfilesSync();
      const found = savedId ? list.find((p) => p.id === savedId) : undefined;
      return found ? found.input : null;
    } catch {
      return null;
    }
  });

  const [candidateHours, setCandidateHours] = useState<number[] | null>(null);
  const [hourCompareBase, setHourCompareBase] = useState<{ hour: number; minute: number } | null>(
    null,
  );
  const [selectedPalaceKey, setSelectedPalaceKey] = useState<PalaceKey>('menh');
  const [selectedStar, setSelectedStar] = useState<PlacedStar | null>(null);
  const [fullscreenChart, setFullscreenChart] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('studio');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [displayPopoverOpen, setDisplayPopoverOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false);
  const [fullReportPrintOpen, setFullReportPrintOpen] = useState(false);
  const [chatFocusSignal, setChatFocusSignal] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const displayPopoverRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => {
      setIsMobileViewport(mq.matches);
      if (!mq.matches) setMobileInspectorOpen(false);
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Listen to Header ⌘K quick command button event
  useEffect(() => {
    const onOpenCmd = () => {
      setShortcutsHelpOpen(false);
      setCommandPaletteOpen(true);
    };
    window.addEventListener('chudich:open-command-palette', onOpenCmd);
    return () => window.removeEventListener('chudich:open-command-palette', onOpenCmd);
  }, []);

  useEffect(() => {
    if (!exportMenuOpen && !displayPopoverOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (exportMenuOpen && exportMenuRef.current && !exportMenuRef.current.contains(ev.target as Node)) {
        setExportMenuOpen(false);
      }
      if (
        displayPopoverOpen &&
        displayPopoverRef.current &&
        !displayPopoverRef.current.contains(ev.target as Node)
      ) {
        setDisplayPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportMenuOpen, displayPopoverOpen]);

  // Clean visual default: core stars + Tứ Hóa + Tuần/Triệt + Đại Vận + Inner-edge Tam Phương Tứ Chính triangle ON by default
  const [displayOptions, setDisplayOptions] = useState<ChartDisplayOptions>(() => ({
    ...DEFAULT_CHART_DISPLAY_OPTIONS,
  }));

  // Hydrate profiles from IndexedDB and stay synced across tabs
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      await ensureDeviceCacheReady();
      const list = await listProfiles();
      if (!active) return;
      setProfiles(list);
      if (activeProfileId && !activeInput) {
        const match = list.find((p) => p.id === activeProfileId);
        if (match) {
          setActiveInput(match.input);
          setIsFormOpen(false);
        }
      }
    };
    void refresh();
    const unsub = subscribeDeviceCache((kind) => {
      if (kind === 'profiles' || kind === 'all') void refresh();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [activeProfileId, activeInput]);

  const activeChart = useMemo(() => {
    if (!activeInput) return null;
    try {
      return calculateZiWeiChart(activeInput);
    } catch {
      return null;
    }
  }, [activeInput]);

  // Deferred chart reference for heavy analytical tabs to maintain crisp INP while stepping years/months
  const deferredChart = useDeferredValue(activeChart);

  const persistActiveId = (id: string | null) => {
    setActiveProfileId(id);
    try {
      if (id) localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, id);
      else localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  /**
   * Handles both Create New Profile and Edit Existing Profile in-place (Full CRUD, zero duplicates).
   */
  const handleCreateOrUpdateSubmit = async (input: ZiWeiChartInput, candidates?: number[]) => {
    const compiled = calculateZiWeiChart(input);
    const isEditing = Boolean(editingProfileId);
    const saved = await upsertProfile({
      existingId: editingProfileId ?? undefined,
      input,
      summary: buildProfileSummary(compiled),
    });
    captureProfileSilently({
      featureUsed: isEditing ? 'Chỉnh sửa Hồ sơ Lá Số Tử Vi' : 'Lập Lá Số Tử Vi Mới',
      chartInput: input,
      solarBirthDate: `${String(compiled.solarDate.day).padStart(2, '0')}/${String(compiled.solarDate.month).padStart(2, '0')}/${compiled.solarDate.year}`,
      lunarBirthDate: `${String(compiled.lunarDate.day).padStart(2, '0')}/${String(compiled.lunarDate.month).padStart(2, '0')}${compiled.lunarDate.isLeap ? ' (Nhuận)' : ''}/${compiled.lunarDate.year}`,
    });
    const nextList = await listProfiles();
    setProfiles(nextList);
    persistActiveId(saved.id);
    setActiveInput(saved.input);
    setEditingProfileId(null);
    setIsFormOpen(false);
    setCandidateHours(candidates ?? null);
    setSelectedPalaceKey('menh');
    setSelectedStar(null);
    setSavedNotice(editingProfileId ? 'Đã cập nhật hồ sơ & lưu đồng bộ' : 'Đã lưu tự động vào thiết bị');
  };

  const handleSaveCurrent = async () => {
    if (!activeInput || !activeChart) return;
    const saved = await upsertProfile({
      existingId: activeProfileId ?? undefined,
      input: activeInput,
      summary: buildProfileSummary(activeChart),
    });
    setProfiles(await listProfiles());
    persistActiveId(saved.id);
    setSavedNotice('Đã lưu đầy đủ hồ sơ vào thiết bị');
  };

  const handleStartEditProfile = (prof: StoredProfileRecord) => {
    setEditingProfileId(prof.id);
    setActiveInput(prof.input);
    persistActiveId(prof.id);
    setIsFormOpen(true);
    setSavedNotice(null);
  };

  const handleDeleteProfile = async (id: string) => {
    await removeProfile(id);
    const nextList = await listProfiles();
    setProfiles(nextList);
    if (activeProfileId === id) {
      persistActiveId(null);
      setActiveInput(null);
      setEditingProfileId(null);
      setIsFormOpen(true);
    }
  };

  const updateTargetYear = useCallback(
    (delta: number) => {
      if (!activeInput) return;
      const currentYear = activeInput.targetYear ?? vnNow.viewYear;
      const nextYear = Math.max(1900, Math.min(2100, currentYear + delta));
      const updated = { ...activeInput, targetYear: nextYear };
      startTransition(() => {
        setActiveInput(updated);
      });
      if (activeProfileId) {
        const compiled = calculateZiWeiChart(updated);
        void upsertProfile({
          existingId: activeProfileId,
          input: updated,
          summary: buildProfileSummary(compiled),
        });
      }
    },
    [activeInput, activeProfileId, vnNow.viewYear],
  );

  const setExactTargetYear = useCallback(
    (year: number) => {
      if (!activeInput) return;
      const clamped = Math.max(1900, Math.min(2100, Math.round(year)));
      const updated = { ...activeInput, targetYear: clamped };
      startTransition(() => {
        setActiveInput(updated);
      });
      if (activeProfileId) {
        const compiled = calculateZiWeiChart(updated);
        void upsertProfile({
          existingId: activeProfileId,
          input: updated,
          summary: buildProfileSummary(compiled),
        });
      }
    },
    [activeInput, activeProfileId],
  );

  const setExactTargetLunarMonth = useCallback(
    (month: number) => {
      if (!activeInput) return;
      const clamped = Math.max(1, Math.min(12, Math.round(month)));
      const updated = { ...activeInput, targetMonth: clamped };
      startTransition(() => {
        setActiveInput(updated);
      });
      if (activeProfileId) {
        const compiled = calculateZiWeiChart(updated);
        void upsertProfile({
          existingId: activeProfileId,
          input: updated,
          summary: buildProfileSummary(compiled),
        });
      }
    },
    [activeInput, activeProfileId],
  );

  const updateTargetLunarMonth = useCallback(
    (delta: number) => {
      if (!activeInput) return;
      const curYear = activeInput.targetYear ?? vnNow.viewYear;
      const curMonth = activeInput.targetMonth ?? vnNow.viewLunarMonth;
      let nextMonth = curMonth + delta;
      let nextYear = curYear;
      if (nextMonth < 1) {
        nextMonth = 12;
        nextYear = Math.max(1900, curYear - 1);
      } else if (nextMonth > 12) {
        nextMonth = 1;
        nextYear = Math.min(2100, curYear + 1);
      }
      const updated = { ...activeInput, targetYear: nextYear, targetMonth: nextMonth };
      startTransition(() => {
        setActiveInput(updated);
      });
      if (activeProfileId) {
        const compiled = calculateZiWeiChart(updated);
        void upsertProfile({
          existingId: activeProfileId,
          input: updated,
          summary: buildProfileSummary(compiled),
        });
      }
    },
    [activeInput, activeProfileId, vnNow.viewYear, vnNow.viewLunarMonth],
  );

  const jumpToToday = useCallback(() => {
    if (!activeInput) return;
    const now = getVietnamCurrentYearMonth();
    const updated = { ...activeInput, targetYear: now.viewYear, targetMonth: now.viewLunarMonth };
    startTransition(() => {
      setActiveInput(updated);
    });
    if (activeProfileId) {
      const compiled = calculateZiWeiChart(updated);
      void upsertProfile({
        existingId: activeProfileId,
        input: updated,
        summary: buildProfileSummary(compiled),
      });
    }
  }, [activeInput, activeProfileId]);

  const shiftBirthHourQuick = useCallback(
    (offsetCanhGio: -1 | 0 | 1) => {
      if (!activeInput) return;
      const base = hourCompareBase ?? { hour: activeInput.hour, minute: activeInput.minute };
      if (!hourCompareBase) {
        setHourCompareBase(base);
      }
      if (offsetCanhGio === 0) {
        startTransition(() => {
          setActiveInput({ ...activeInput, hour: base.hour, minute: base.minute });
        });
        setHourCompareBase(null);
        return;
      }
      const baseBranch = hourToBranchIndex(base.hour);
      const targetBranch = (baseBranch + offsetCanhGio + 12) % 12;
      const canhInfo = CANH_GIO_LIST.find((c) => c.branchIdx === targetBranch);
      const nextHour = canhInfo ? canhInfo.representativeHour : (base.hour + offsetCanhGio * 2 + 24) % 24;
      startTransition(() => {
        setActiveInput({ ...activeInput, hour: nextHour, minute: 0 });
      });
    },
    [activeInput, hourCompareBase],
  );

  const handleSwitchSchoolPreset = useCallback(
    (nextSchool: BrightnessSchoolId) => {
      if (!activeInput) return;
      const preset = getSchoolPresetRuleConfig(nextSchool);
      const updated: ZiWeiChartInput = {
        ...activeInput,
        schoolId: nextSchool === 'toan_thu' ? 'toan_thu_v1' : 'nam_phai_vn_v1',
        ruleConfig: {
          ...activeInput.ruleConfig,
          ...preset,
        },
      };
      startTransition(() => {
        setActiveInput(updated);
        setSelectedStar(null);
      });
      if (activeProfileId) {
        const compiled = calculateZiWeiChart(updated);
        void upsertProfile({
          existingId: activeProfileId,
          input: updated,
          summary: buildProfileSummary(compiled),
        });
      }
      setSavedNotice(
        nextSchool === 'toan_thu'
          ? 'Đã chuyển sang trường phái Tử Vi Đẩu Số Toàn Thư (đồng bộ độ sáng, Tứ Hóa & Hỏa/Linh).'
          : 'Đã chuyển về trường phái Nam Phái — Vân Đằng Thái Thứ Lang (mặc định).',
      );
    },
    [activeInput, activeProfileId],
  );

  const handleSelectProfileQuick = useCallback((prof: StoredProfileRecord) => {
    persistActiveId(prof.id);
    setEditingProfileId(null);
    startTransition(() => {
      setActiveInput(prof.input);
    });
    setHourCompareBase(null);
    setIsFormOpen(false);
    setProfileDrawerOpen(false);
    setCandidateHours(null);
    setSelectedPalaceKey('menh');
    setSelectedStar(null);
    setSavedNotice(null);
  }, []);

  const handleExportReportJson = () => {
    if (!activeChart) return;
    const fullReport = buildFullNatalReport(activeChart);
    const blob = new Blob([JSON.stringify({ chart: activeChart, report: fullReport }, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chudich-laso-${activeChart.chartId}-${activeChart.annualLayer.targetYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportReportMarkdown = () => {
    if (!activeChart) return;
    const fullReport = buildFullNatalReport(activeChart);
    const md = exportReportToMarkdown(activeChart, fullReport);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chudich-baocao-${activeChart.chartId}-${activeChart.annualLayer.targetYear}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectPalace = useCallback((k: PalaceKey) => {
    setSelectedPalaceKey(k);
    setSelectedStar(null);
  }, []);

  const handleSelectStar = useCallback((star: PlacedStar, palaceKey: PalaceKey) => {
    setSelectedPalaceKey(palaceKey);
    setSelectedStar(star);
  }, []);

  const movePalaceByArrow = useCallback(
    (dir: PalaceArrowDirection) => {
      if (!activeChart) return;
      const cur = activeChart.palaces.find((p) => p.palaceKey === selectedPalaceKey);
      if (!cur) return;
      const pos = BRANCH_RING_GRID[cur.branchIdx];
      if (!pos) return;
      const delta =
        dir === 'left'
          ? { dr: 0, dc: -1 }
          : dir === 'right'
            ? { dr: 0, dc: 1 }
            : dir === 'up'
              ? { dr: -1, dc: 0 }
              : { dr: 1, dc: 0 };

      // Try stepping 1..3 cells along direction to jump cleanly across the center Tian Pan
      for (let step = 1; step <= 3; step++) {
        const nr = pos.row + delta.dr * step;
        const nc = pos.col + delta.dc * step;
        const matchEntry = Object.entries(BRANCH_RING_GRID).find(
          ([, p]) => p.row === nr && p.col === nc,
        );
        if (matchEntry) {
          const branchIdx = Number(matchEntry[0]);
          const nextPalace = activeChart.palaces.find((p) => p.branchIdx === branchIdx);
          if (nextPalace) {
            handleSelectPalace(nextPalace.palaceKey);
            return;
          }
        }
      }
      // Fallback: step sequentially around the 12-palace ring
      const curIdx = activeChart.palaces.findIndex((p) => p.palaceKey === selectedPalaceKey);
      const shift = dir === 'right' || dir === 'down' ? 1 : -1;
      const nextP = activeChart.palaces[(curIdx + shift + 12) % 12];
      if (nextP) handleSelectPalace(nextP.palaceKey);
    },
    [activeChart, selectedPalaceKey, handleSelectPalace],
  );

  const toggleChartLayerShortcut = useCallback((layer: ChartLayerShortcutKey) => {
    startTransition(() => {
      setDisplayOptions((prev) => {
        if (layer === 'major') return { ...prev, showMajorPeriodLayer: !prev.showMajorPeriodLayer };
        if (layer === 'annual') return { ...prev, showAnnualPalaceLayer: !prev.showAnnualPalaceLayer };
        if (layer === 'minor') return { ...prev, showMinorLimitLayer: !prev.showMinorLimitLayer };
        if (layer === 'monthly') return { ...prev, showLunarMonthLayer: !prev.showLunarMonthLayer };
        return { ...prev, showFlyingStarsLayer: !prev.showFlyingStarsLayer };
      });
    });
  }, []);

  const handleFocusChat = useCallback(() => {
    setWorkspaceMode('studio');
    setChatFocusSignal((n) => n + 1);
  }, []);

  useKeyboardShortcuts(
    {
      onOpenCommandPalette: () => {
        setShortcutsHelpOpen(false);
        setCommandPaletteOpen((v) => !v);
      },
      onEscape: () => {
        setCommandPaletteOpen(false);
        setShortcutsHelpOpen(false);
        setExportMenuOpen(false);
        setDisplayPopoverOpen(false);
        setProfileDrawerOpen(false);
      },
      onPrevYear: activeChart ? () => updateTargetYear(-1) : undefined,
      onNextYear: activeChart ? () => updateTargetYear(1) : undefined,
      onPrevMonth: activeChart ? () => updateTargetLunarMonth(-1) : undefined,
      onNextMonth: activeChart ? () => updateTargetLunarMonth(1) : undefined,
      onToday: activeChart ? jumpToToday : undefined,
      onMovePalace: activeChart && !isFormOpen ? movePalaceByArrow : undefined,
      onSelectPalaceIndex:
        activeChart && !isFormOpen
          ? (idx) => {
              const p = activeChart.palaces[idx];
              if (p) {
                setWorkspaceMode('studio');
                handleSelectPalace(p.palaceKey);
              }
            }
          : undefined,
      onToggleLayer: activeChart && !isFormOpen ? toggleChartLayerShortcut : undefined,
      onOpenScorePanel: activeChart && !isFormOpen ? () => setWorkspaceMode('scores') : undefined,
      onFocusChat: activeChart && !isFormOpen ? handleFocusChat : undefined,
      onOpenShortcutsHelp: () => {
        setCommandPaletteOpen(false);
        setShortcutsHelpOpen((v) => !v);
      },
    },
    true,
  );

  const lifespanBounds = useMemo(
    () => (activeChart ? getLifespanYearBounds(activeChart) : { minYear: 1940, maxYear: 2060 }),
    [activeChart],
  );

  const editingProfile = editingProfileId
    ? profiles.find((p) => p.id === editingProfileId) ?? null
    : null;
  const activeProfileRecord = activeProfileId
    ? profiles.find((p) => p.id === activeProfileId) ?? null
    : null;
  const panelChart = deferredChart ?? activeChart;

  const activeExtraLayerCount =
    Number(Boolean(displayOptions.showAnnualPalaceLayer)) +
    Number(Boolean(displayOptions.showMinorLimitLayer)) +
    Number(Boolean(displayOptions.showLunarMonthLayer)) +
    Number(Boolean(displayOptions.showFlyingStarsLayer)) +
    Number(Boolean(displayOptions.showSixHarmony)) +
    Number(Boolean(hourCompareBase));

  const activeAspectExportOptions = useMemo(
    () => ({
      focalPalaceKey: selectedPalaceKey,
      showTriangle: displayOptions.showLinks,
      showSixHarmony: displayOptions.showSixHarmony,
      showFlyingStars: Boolean(displayOptions.showFlyingStarsLayer),
    }),
    [
      selectedPalaceKey,
      displayOptions.showLinks,
      displayOptions.showSixHarmony,
      displayOptions.showFlyingStarsLayer,
    ],
  );

  return (
    <div className="fade-in min-w-0">
      {isFormOpen || !activeChart ? (
        <div className="mx-auto w-[min(1100px,calc(100%-20px))] py-5 sm:w-[min(1100px,calc(100%-32px))] md:py-7">
          {profiles.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-gold/70 bg-card-soft/70 px-3.5 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Bạn đang có <strong className="text-foreground">{profiles.length} hồ sơ</strong> đã lưu đồng bộ trên thiết bị này.
              </span>
              <button
                type="button"
                onClick={() => setProfileDrawerOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border-gold bg-card px-3 font-semibold text-foreground transition-colors hover:border-gold hover:bg-accent"
              >
                <FolderOpen className="size-3.5 text-gold-soft" />
                Mở danh sách Hồ sơ ({profiles.length})
              </button>
            </div>
          )}

          <NatalChartForm
            key={editingProfileId ?? 'new-chart'}
            initialInput={activeInput ?? undefined}
            editingLabel={editingProfile?.label}
            onCancelEdit={
              activeInput
                ? () => {
                    setEditingProfileId(null);
                    setIsFormOpen(false);
                  }
                : undefined
            }
            onSubmit={(inp, cands) => void handleCreateOrUpdateSubmit(inp, cands)}
          />
        </div>
      ) : (
        <>
          {/* DẢI 2: Unified Profile & Temporal Bar — PC (>=1024px) 1 sticky row <=52px; Mobile (<768px) 3 clean non-sticky rows */}
          <div
            data-testid="ziwei-unified-control-bar"
            className="relative z-30 border-b border-border-gold/75 bg-background/95 backdrop-blur-md lg:sticky lg:top-0"
          >
            <div className="mx-auto flex w-[min(1600px,calc(100%-16px))] flex-col gap-1.5 py-2 sm:w-[min(1600px,calc(100%-32px))] lg:min-h-[52px] lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:py-1.5">
              {/* PC Left / Mobile Row 1: [Hồ sơ ▾] + [Hiển thị ▾] + [Xuất & In ▾] + [Mở rộng 100%] */}
              <div
                data-testid="ziwei-bar-row-actions"
                className="flex min-w-0 items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setProfileDrawerOpen(true)}
                  aria-label="Mở danh sách hồ sơ lá số đã lưu"
                  className="inline-flex min-h-[40px] min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-border-gold/80 bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-gold hover:bg-accent/60 lg:min-h-[36px] lg:flex-initial lg:max-w-[220px]"
                >
                  <FolderOpen className="size-3.5 shrink-0 text-gold-soft" />
                  <span className="truncate">
                    {activeProfileRecord?.label || activeChart.input.fullName || 'Hồ sơ'}
                  </span>
                  <span className="shrink-0 rounded-full bg-accent px-1.5 py-[1px] text-[10px] font-bold text-gold-soft">
                    {profiles.length}
                  </span>
                  <ChevronDown className="size-3 shrink-0 opacity-65" />
                </button>

                {/* Display & Options Popover */}
                <div ref={displayPopoverRef} className="relative shrink-0">
                  <button
                    type="button"
                    aria-expanded={displayPopoverOpen}
                    aria-haspopup="dialog"
                    onClick={() => {
                      setExportMenuOpen(false);
                      setDisplayPopoverOpen((v) => !v);
                    }}
                    className={cn(
                      'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors lg:min-h-[36px]',
                      displayPopoverOpen
                        ? 'border-gold bg-accent text-foreground'
                        : 'border-border bg-card text-foreground hover:border-gold',
                    )}
                  >
                    <SlidersHorizontal className="size-3.5 text-gold-soft" />
                    <span className="hidden xl:inline">Hiển thị &amp; Tùy chọn</span>
                    <span className="xl:hidden">Hiển thị</span>
                    {activeExtraLayerCount > 0 && (
                      <span className="rounded-full bg-primary px-1.5 py-[1px] text-[10px] font-bold text-primary-foreground">
                        {activeExtraLayerCount}
                      </span>
                    )}
                    <ChevronDown className="size-3 opacity-65" />
                  </button>

                  {displayPopoverOpen && (
                    <div
                      role="dialog"
                      aria-label="Hiển thị và tùy chọn lá số"
                      className="absolute right-0 top-[calc(100%+6px)] z-50 w-[min(344px,calc(100vw-20px))] space-y-3 rounded-xl border border-border-gold bg-card p-3.5 text-xs shadow-2xl lg:left-0 lg:right-auto"
                    >
                      {/* School Preset + Integrity Badge */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                            Trường phái &amp; Độ sáng
                          </span>
                          {activeChart.validationReport && (
                            <span
                              title={`Kiểm định: ${activeChart.validationReport.totalChecksRun} tiêu chí`}
                              className="inline-flex items-center gap-1 rounded-md border border-border-gold bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-gold-soft"
                            >
                              <ShieldCheck className="size-3" />
                              {activeChart.validationReport.overallStatus === 'PASS'
                                ? 'Đạt chuẩn'
                                : 'Lưu ý'}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-card-soft p-0.5">
                          <button
                            type="button"
                            onClick={() => handleSwitchSchoolPreset('nam_phai')}
                            aria-pressed={activeChart.ruleConfig.brightnessTable === 'nam_phai'}
                            className={cn(
                              'min-h-[36px] rounded-md px-2 text-xs font-semibold transition-colors',
                              activeChart.ruleConfig.brightnessTable === 'nam_phai'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground',
                            )}
                          >
                            Nam Phái
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchSchoolPreset('toan_thu')}
                            aria-pressed={activeChart.ruleConfig.brightnessTable === 'toan_thu'}
                            className={cn(
                              'min-h-[36px] rounded-md px-2 text-xs font-semibold transition-colors',
                              activeChart.ruleConfig.brightnessTable === 'toan_thu'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground',
                            )}
                          >
                            Toàn Thư
                          </button>
                        </div>
                      </div>

                      {/* Birth-Hour Quick Compare (-2h / Gốc / +2h) */}
                      {activeInput && (
                        <div className="space-y-1.5 border-t border-border/70 pt-2.5">
                          <div className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                            <Clock className="size-3" />
                            Khảo giờ sinh (±2h)
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={() => shiftBirthHourQuick(-1)}
                              className="min-h-[36px] rounded-lg border border-border bg-card-soft px-2 text-[11px] font-medium text-foreground hover:border-gold"
                            >
                              ← Giờ trước
                            </button>
                            <button
                              type="button"
                              onClick={() => shiftBirthHourQuick(0)}
                              className={cn(
                                'min-h-[36px] rounded-lg border px-2 text-[11px] font-semibold',
                                hourCompareBase
                                  ? 'border-cinnabar/55 bg-cinnabar-soft/50 text-cinnabar-text'
                                  : 'border-border-gold bg-accent/65 text-foreground',
                              )}
                            >
                              Giờ {activeChart.pillars.hour.branch}
                              {hourCompareBase ? ' (Gốc)' : ''}
                            </button>
                            <button
                              type="button"
                              onClick={() => shiftBirthHourQuick(1)}
                              className="min-h-[36px] rounded-lg border border-border bg-card-soft px-2 text-[11px] font-medium text-foreground hover:border-gold"
                            >
                              Giờ sau →
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Display Layers Grid */}
                      <div className="space-y-1.5 border-t border-border/70 pt-2.5">
                        <div className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
                          <Layers className="size-3" />
                          Lớp hiển thị trên Lá Số
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { key: 'showLinks', label: 'Tam giác chiếu' },
                              { key: 'showSixHarmony', label: 'Đường Nhị hợp' },
                              { key: 'showFlyingStarsLayer', label: 'Mũi tên Phi Hóa' },
                              { key: 'showMajorPeriodLayer', label: 'Đại Vận' },
                              { key: 'showAnnualPalaceLayer', label: 'Lưu Niên' },
                              { key: 'showMinorLimitLayer', label: 'Tiểu Vận' },
                              { key: 'showLunarMonthLayer', label: 'Lưu Nguyệt' },
                              { key: 'showMinorStars', label: 'Phụ tinh' },
                              { key: 'showTuHoaBadges', label: 'Nhãn Tứ Hóa' },
                              { key: 'showAnnualLayer', label: 'Sao lưu' },
                            ] as const
                          ).map(({ key, label }) => {
                            const active = Boolean(displayOptions[key]);
                            return (
                              <button
                                key={key}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  startTransition(() => {
                                    setDisplayOptions((prev) => ({ ...prev, [key]: !prev[key] }));
                                  })
                                }
                                className={cn(
                                  'min-h-[36px] rounded-lg border px-2.5 text-left text-[11px] font-medium transition-colors',
                                  active
                                    ? 'border-gold bg-accent font-semibold text-foreground'
                                    : 'border-border bg-card-soft/50 text-muted-foreground hover:border-gold/60 hover:text-foreground',
                                )}
                              >
                                {active ? '✓ ' : ''}
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Zoom Scale + Shortcuts Help */}
                      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                        <div className="inline-flex items-center rounded-lg border border-border bg-card-soft">
                          <button
                            type="button"
                            aria-label="Thu nhỏ lá số"
                            onClick={() =>
                              setDisplayOptions((prev) => ({
                                ...prev,
                                zoomScale: Math.max(
                                  0.85,
                                  Number(((prev.zoomScale ?? 1) - 0.05).toFixed(2)),
                                ),
                              }))
                            }
                            className="inline-flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
                          >
                            <ZoomOut className="size-3.5" />
                          </button>
                          <span className="px-1.5 font-mono text-[11px] font-semibold text-foreground">
                            {Math.round((displayOptions.zoomScale ?? 1) * 100)}%
                          </span>
                          <button
                            type="button"
                            aria-label="Phóng to lá số"
                            onClick={() =>
                              setDisplayOptions((prev) => ({
                                ...prev,
                                zoomScale: Math.min(
                                  1.15,
                                  Number(((prev.zoomScale ?? 1) + 0.05).toFixed(2)),
                                ),
                              }))
                            }
                            className="inline-flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
                          >
                            <ZoomIn className="size-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDisplayPopoverOpen(false);
                            setShortcutsHelpOpen(true);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-muted-foreground hover:border-gold hover:text-foreground"
                        >
                          <Keyboard className="size-3.5" />
                          Phím tắt (?)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Export, Save & Edit Dropdown */}
                <div ref={exportMenuRef} className="relative shrink-0">
                  <button
                    type="button"
                    aria-expanded={exportMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      setDisplayPopoverOpen(false);
                      setExportMenuOpen((v) => !v);
                    }}
                    className={cn(
                      'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors lg:min-h-[36px]',
                      exportMenuOpen
                        ? 'border-gold bg-primary text-primary-foreground'
                        : 'border-border-gold bg-primary text-primary-foreground hover:opacity-95',
                    )}
                  >
                    <Download className="size-3.5" />
                    <span>Xuất &amp; In</span>
                    <ChevronDown className="size-3 opacity-80" />
                  </button>

                  {exportMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-[calc(100%+6px)] z-50 w-60 rounded-xl border border-border-gold bg-card p-1.5 shadow-2xl lg:left-0 lg:right-auto"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          void handleSaveCurrent();
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-accent"
                      >
                        <Save className="size-3.5 text-primary" />
                        Lưu đồng bộ hồ sơ hiện tại
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          setEditingProfileId(activeProfileId);
                          setIsFormOpen(true);
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                      >
                        <Pencil className="size-3.5 text-gold-soft" />
                        Sửa thông tin sinh
                      </button>
                      <div className="my-1 border-t border-border/70" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          void exportZiWeiChartPng(activeChart, activeAspectExportOptions);
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                      >
                        <ImageIcon className="size-3.5 text-primary" />
                        Xuất PNG Lá Số 12 Cung
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          setFullReportPrintOpen(true);
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg bg-accent/60 px-3 py-2 text-left text-xs font-bold text-primary hover:bg-accent"
                      >
                        <Printer className="size-3.5 text-primary" />
                        Xuất Báo Cáo PDF Đầy Đủ (A4)
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          const menhP = activeChart.palaces.find((p) => p.isMenh);
                          const menhMajors =
                            menhP?.stars
                              .filter((s) => s.category === 'chinh_tinh')
                              .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
                              .join(', ') || 'Vô Chính Diệu';
                          exportSummaryCardPng({
                            fileName: `chudich-tomtat-laso-${activeChart.chartId}.png`,
                            categoryLabel: 'Tóm Tắt Lá Số Tử Vi Nam Phái',
                            title: activeChart.input.fullName || 'Lá Số Tử Vi',
                            subtitle: `${activeChart.yinYangGender} · ${activeChart.pillars.year.label} (${activeChart.solarDate.day}/${activeChart.solarDate.month}/${activeChart.solarDate.year} DL)`,
                            highlights: [
                              { label: 'Bản Mệnh Nạp Âm', value: activeChart.banMenh.name },
                              { label: 'Ngũ Hành Cục', value: activeChart.cuc.name },
                              {
                                label: 'Cung Mệnh',
                                value: `${menhP?.stem || ''} ${menhP?.branch || ''} · ${menhMajors}`,
                              },
                              { label: 'Thân Cư', value: activeChart.thanCuPalaceName },
                              {
                                label: 'Mệnh / Thân Chủ',
                                value: `${activeChart.menhChu} / ${activeChart.thanChu}`,
                              },
                              {
                                label: 'Năm Luận Giải',
                                value: `${activeChart.annualLayer.targetYear} (${activeChart.annualLayer.lunarAge} tuổi âm)`,
                              },
                            ],
                            bullets: [
                              activeChart.menhCucRelation,
                              activeChart.patterns.length > 0
                                ? `Cách cục nổi bật: ${activeChart.patterns.slice(0, 3).map((p) => p.name).join(', ')}`
                                : 'Cấu trúc lá số vận hành cân bằng theo Tam Phương Tứ Chính.',
                              activeChart.annualLayer.activeMajorPeriod
                                ? `Đại Hạn hiện tại tại Cung ${activeChart.annualLayer.activeMajorPeriod.palaceName} (${activeChart.annualLayer.activeMajorPeriod.startAge}–${activeChart.annualLayer.activeMajorPeriod.endAge} tuổi).`
                                : 'Theo dõi vận hạn theo Đại Hạn và Lưu Niên hằng năm.',
                            ],
                          });
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                      >
                        <ImageIcon className="size-3.5 text-gold-soft" />
                        Xuất Thẻ Tóm Tắt (PNG)
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          handleExportReportMarkdown();
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                      >
                        <FileText className="size-3.5 text-muted-foreground" />
                        Tải Báo Cáo Markdown (.md)
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          handleExportReportJson();
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                      >
                        <Download className="size-3.5 text-muted-foreground" />
                        Tải Dữ Liệu JSON Chuẩn
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          window.print();
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                      >
                        <Printer className="size-3.5 text-muted-foreground" />
                        In nhanh màn hình hiện tại
                      </button>
                    </div>
                  )}
                </div>

                {/* Desktop 100% Full-Width Chart Toggle (hides/shows PalaceInspector column in 1 click) */}
                {workspaceMode === 'studio' && (
                  <button
                    type="button"
                    aria-pressed={fullscreenChart}
                    aria-label={
                      fullscreenChart
                        ? 'Hiện lại khung luận giải bên phải'
                        : 'Mở rộng Lá Số 100% chiều ngang'
                    }
                    title={
                      fullscreenChart ? 'Hiện khung Luận giải' : 'Mở rộng Lá Số 100%'
                    }
                    onClick={() => setFullscreenChart((v) => !v)}
                    className={cn(
                      'hidden min-h-[36px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors xl:inline-flex',
                      fullscreenChart
                        ? 'border-gold bg-accent text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
                    )}
                  >
                    {fullscreenChart ? (
                      <>
                        <Minimize2 className="size-3.5" />
                        <span>Chia 2 cột</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="size-3.5" />
                        <span>Mở rộng 100%</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* PC Right / Mobile Row 2 + Row 3: Temporal Controls (Year + Lunar Month + Today) */}
              <div
                data-testid="ziwei-temporal-controls"
                className="flex w-full flex-col gap-1.5 lg:w-auto lg:flex-row lg:items-center lg:gap-1.5"
              >
                {/* Mobile Row 2 (grid-cols-[40px_1fr_40px]) / PC Year Stepper */}
                <div className="grid w-full grid-cols-[40px_1fr_40px] items-center rounded-lg border border-border bg-card lg:inline-flex lg:w-auto lg:shrink-0">
                  <button
                    type="button"
                    onClick={() => updateTargetYear(-1)}
                    aria-label="Lùi 1 năm xem hạn"
                    title="Lùi 1 năm ([)"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-l-lg text-xs font-bold text-foreground hover:bg-accent lg:min-h-[34px] lg:min-w-[32px]"
                  >
                    ←
                  </button>
                  <select
                    aria-label="Chọn bất kỳ năm xem hạn"
                    value={activeChart.annualLayer.targetYear}
                    onChange={(e) => setExactTargetYear(Number(e.target.value))}
                    className="min-h-[40px] min-w-0 w-full cursor-pointer border-0 bg-transparent px-1.5 py-0 text-center text-base font-bold text-primary outline-none lg:min-h-[34px] lg:w-auto lg:text-left lg:text-xs"
                  >
                    {Array.from(
                      { length: lifespanBounds.maxYear - lifespanBounds.minYear + 1 },
                      (_, i) => lifespanBounds.minYear + i,
                    ).map((yr) => {
                      const age = yr - activeChart.lunarDate.year + 1;
                      return (
                        <option key={yr} value={yr} className="bg-card text-foreground">
                          {yr} · {getYearPillar(yr).label} ({age}t)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => updateTargetYear(1)}
                    aria-label="Tiến 1 năm xem hạn"
                    title="Tiến 1 năm (])"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-r-lg text-xs font-bold text-foreground hover:bg-accent lg:min-h-[34px] lg:min-w-[32px]"
                  >
                    →
                  </button>
                </div>

                {/* Mobile Row 3 (grid-cols-[1fr_auto] gap-2) / PC Month + Hôm nay */}
                <div className="grid w-full grid-cols-[1fr_auto] items-center gap-2 lg:inline-flex lg:w-auto lg:shrink-0 lg:gap-1.5">
                  <select
                    aria-label="Chọn Tháng Âm lịch xem hạn"
                    value={activeChart.annualLayer.targetLunarMonth}
                    onChange={(e) => setExactTargetLunarMonth(Number(e.target.value))}
                    className="min-h-[40px] min-w-0 w-full cursor-pointer rounded-lg border border-border bg-card px-2 py-0 text-base font-semibold text-foreground lg:min-h-[34px] lg:w-auto lg:text-xs"
                  >
                    {Array.from({ length: 12 }, (_, idx) => {
                      const m = idx + 1;
                      const branchIdx = (m + 1) % 12;
                      const pillar = getMonthPillarFromBranch(
                        activeChart.annualLayer.yearPillar.stemIdx,
                        branchIdx,
                      );
                      return (
                        <option key={m} value={m} className="bg-card text-foreground">
                          Th{m} ÂL · {pillar.label}
                        </option>
                      );
                    })}
                  </select>

                  <button
                    type="button"
                    onClick={jumpToToday}
                    title="Quay về Năm & Tháng hiện tại (T)"
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-border-gold bg-accent/65 px-3 text-xs font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground lg:min-h-[34px] lg:px-2.5"
                  >
                    <RotateCcw className="size-3" />
                    <span>Hôm nay</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Main Workspace Container */}
          <div className="mx-auto w-[min(1600px,calc(100%-16px))] space-y-3 py-3 sm:w-[min(1600px,calc(100%-32px))]">
            {/* Dismissible Feedback Toast / Notice */}
            {savedNotice && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border-gold bg-accent/55 px-3.5 py-2 text-xs font-medium text-foreground">
                <span>{savedNotice}</span>
                <button
                  type="button"
                  onClick={() => setSavedNotice(null)}
                  aria-label="Đóng thông báo"
                  className="rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {/* Birth Time Candidates Switcher (shown only when user selected multi-hour comparison) */}
            {candidateHours && candidateHours.length > 1 && activeInput && (
              <div className="oriental-card-gold space-y-2 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Khảo Giờ Sinh — Đang so sánh {candidateHours.length} canh giờ ứng viên:
                  </span>
                  <Badge variant="outline">
                    Mệnh hiện tại: {activeChart.palaces.find((p) => p.isMenh)?.branch} · {activeChart.cuc.name}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {candidateHours.map((repHour) => {
                    const info = CANH_GIO_LIST.find((c) => c.representativeHour === repHour);
                    const isCurrent = activeInput.hour === repHour;
                    return (
                      <button
                        key={repHour}
                        type="button"
                        onClick={() =>
                          startTransition(() => {
                            setActiveInput({ ...activeInput, hour: repHour, minute: 0 });
                          })
                        }
                        className={cn(
                          'min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                          isCurrent
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-foreground hover:border-gold',
                        )}
                      >
                        Giờ {info?.branch} ({info?.rangeLabel})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DẢI 3: Module Navigation Strip (min-h-[44px], zero clipping on Mobile/PC, smooth horizontal scroll) */}
            <nav
              aria-label="Phân hệ Tử Vi"
              data-testid="ziwei-module-tabs"
              className="toolbar-scroll-x flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card-soft/75 px-1.5 py-1.5"
            >
              {(
                [
                  { id: 'studio', label: 'Lá Số 12 Cung', icon: LayoutGrid },
                  { id: 'scores', label: 'Chấm Điểm', icon: Award },
                  { id: 'three_eras', label: '3 Thì', icon: History },
                  { id: 'journal', label: 'Nghiệm Lý', icon: BookMarked },
                  { id: 'almanac', label: 'Vận Khí', icon: Sun },
                  { id: 'eight_step', label: 'Luận Giải', icon: Layers },
                  { id: 'overview', label: 'Tổng Quan', icon: Compass },
                  { id: 'menh', label: 'Cung Mệnh', icon: UserCheck },
                  { id: 'report', label: 'Báo Cáo 12 Cung', icon: BookOpen },
                  { id: 'temporal', label: 'Vận Hạn', icon: Calendar },
                  { id: 'bazi', label: 'Bát Tự', icon: Scale },
                  { id: 'hopban', label: 'Tương Hợp', icon: Users },
                  { id: 'trachnhat', label: 'Trạch Nhật', icon: CalendarCheck },
                  { id: 'encyclopedia', label: 'Bách Khoa Sao', icon: Star },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-current={workspaceMode === mode.id ? 'page' : undefined}
                  onClick={() =>
                    startTransition(() => {
                      setWorkspaceMode(mode.id);
                    })
                  }
                  className={cn(
                    'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                    workspaceMode === mode.id
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-card hover:text-foreground',
                  )}
                >
                  <mode.icon className="size-3.5 shrink-0" />
                  <span>{mode.label}</span>
                </button>
              ))}
            </nav>

            {/* ACTIVE WORKSPACE VIEW */}
            {workspaceMode === 'studio' && (
              <div
                className={cn(
                  'grid grid-cols-1 gap-4',
                  !fullscreenChart &&
                    'xl:grid-cols-[minmax(0,63fr)_minmax(0,37fr)] xl:items-start',
                )}
              >
                {/* Left 63% Column: Spacious 4×4 Chart + Toolbar + Aspect Legend */}
                <div className="min-w-0">
                  <NatalChartGrid
                    chart={activeChart}
                    selectedPalaceKey={selectedPalaceKey}
                    selectedStarId={selectedStar?.id ?? null}
                    onSelectPalace={handleSelectPalace}
                    onSelectStar={(star, pk) => {
                      handleSelectStar(star, pk);
                      if (isMobileViewport) setMobileInspectorOpen(true);
                    }}
                    onOpenMobileInspector={(pk) => {
                      handleSelectPalace(pk);
                      if (isMobileViewport) setMobileInspectorOpen(true);
                    }}
                    options={displayOptions}
                    onChangeTargetYear={setExactTargetYear}
                    onChangeTargetLunarMonth={setExactTargetLunarMonth}
                    onUpdateDisplayOptions={setDisplayOptions}
                    hideEmbeddedTemporalBar
                  />
                </div>

                {/* Right 37% Column: Viewport-locked Independently Scrollable PalaceInspector on PC >=1280px */}
                {!fullscreenChart && !isMobileViewport && (
                  <div className="min-w-0 xl:sticky xl:top-[64px] xl:h-[calc(100dvh-80px)] xl:overflow-hidden">
                    <PalaceInspector
                      chart={activeChart}
                      profileId={activeProfileId ?? undefined}
                      selectedPalaceKey={selectedPalaceKey}
                      selectedStar={selectedStar}
                      onSelectPalace={handleSelectPalace}
                      onSelectStar={setSelectedStar}
                      focusChatSignal={chatFocusSignal}
                    />
                  </div>
                )}

                {/* Mobile (< 768px): Bottom Sheet Full-Height Drawer */}
                {isMobileViewport && mobileInspectorOpen && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Khung luận giải và hỏi đáp chi tiết cung"
                    className="fixed inset-0 z-[72] flex items-end bg-black/55 backdrop-blur-[2px]"
                    onClick={() => setMobileInspectorOpen(false)}
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-border-gold bg-background shadow-2xl transition-transform duration-200 ease-out safe-pb"
                    >
                      <div
                        className="mx-auto mt-2 mb-1 h-1.5 w-12 shrink-0 rounded-full bg-border-gold/70"
                        aria-hidden="true"
                      />
                      <div className="min-h-0 flex-1 overflow-hidden">
                        <PalaceInspector
                          chart={activeChart}
                          profileId={activeProfileId ?? undefined}
                          selectedPalaceKey={selectedPalaceKey}
                          selectedStar={selectedStar}
                          onSelectPalace={handleSelectPalace}
                          onSelectStar={setSelectedStar}
                          focusChatSignal={chatFocusSignal}
                          onCloseDrawer={() => setMobileInspectorOpen(false)}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <Suspense fallback={<WorkspacePanelFallback />}>
              {workspaceMode === 'scores' && panelChart && (
                <ChartScoreOverview
                  chart={panelChart}
                  selectedPalaceKey={selectedPalaceKey}
                  onSelectPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'three_eras' && panelChart && (
                <ThreeEraTimelineView
                  chart={panelChart}
                  onSelectYear={(year) => {
                    setExactTargetYear(year);
                  }}
                  onJumpToPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'eight_step' && panelChart && (
                <EightStepInterpretationView
                  chart={panelChart}
                  profileId={activeProfileId ?? undefined}
                  onJumpToPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                  onSwitchInput={(nextInput) => {
                    setActiveInput(nextInput);
                    setSavedNotice(
                      `Đã hiệu chỉnh sang giờ ${String(nextInput.hour).padStart(2, '0')}:${String(nextInput.minute).padStart(2, '0')} (${nextInput.day}/${nextInput.month}/${nextInput.year}) theo kết quả nghiệm lý.`,
                    );
                  }}
                />
              )}

              {workspaceMode === 'overview' && panelChart && (
                <ModuleAiAdvisor
                  mode="chart_overview"
                  scopeId={panelChart.chartId}
                  subKey="full_chart_overview"
                  title={`Tổng Quan & Nền Tảng Toàn Lá Số — ${panelChart.input.fullName || 'Mệnh chủ'}`}
                  subtitle="Luận giải trọn vẹn 8 mục cố định: Khung nền Âm Dương – Mệnh Cục – Đất Mệnh, Chủ Mệnh/Thân & An Thân, Lai Nhân Cung, Cân Lượng, Tuần–Triệt toàn bàn, Kết hợp 12 cung & Điểm số, Quá Khứ – Hiện Tại – Vị Lai và Định hướng tổng thể."
                  buttonLabel="Luận Tổng Quan Toàn Lá Số"
                  profileId={activeProfileId ?? undefined}
                  chartId={panelChart.chartId}
                  chart={panelChart}
                  targetYear={panelChart.annualLayer.targetYear}
                  buildContext={() => buildChartOverviewContext(panelChart)}
                  postProcessText={(raw) => validateEightStepOutput(panelChart, raw).sanitizedText}
                  userRequest="Hãy viết bài Tổng Quan & Nền Tảng Toàn Lá Số theo đúng trình tự 8 mục cố định: (1) Khung Nền Bản Mệnh (Âm Dương Thuận/Nghịch lý, Mệnh–Cục, Mệnh trên Đất); (2) Chủ Mệnh, Chủ Thân & Cung An Thân; (3) Lai Nhân Cung & Gốc Nghiệp Duyên Tứ Hóa; (4) Cân Lượng Viên Thiên Cang; (5) Bức Tranh Tuần – Triệt Toàn Bàn; (6) Tổng Hợp Kết Hợp 12 Cung, Tam Phương Tứ Chính & Bản Đồ Phi Tinh; (7) Luận Giải Quá Khứ – Hiện Tại – Vị Lai; (8) Định Hướng Tổng Thể & Chiến Lược Ứng Xử."
                />
              )}

              {workspaceMode === 'menh' && panelChart && (
                <ModuleAiAdvisor
                  mode="menh_palace"
                  scopeId={panelChart.chartId}
                  subKey="menh"
                  title={`Luận Chuyên Sâu Cung Mệnh — ${panelChart.input.fullName || 'Mệnh chủ'}`}
                  subtitle="Đào sâu riêng Cung Mệnh theo đúng 6 bước chuẩn: Tóm tắt & Định vị Đất Trường Sinh, Giải mã từng sao bản cung, Phân tích Tuần–Triệt, Tam phương tứ chính – Giáp – Nhị hợp – Lục hại, Mạch Phi Hóa & Quá Khứ – Hiện Tại – Vị Lai, và Cách chế hóa."
                  buttonLabel="Luận Chuyên Sâu Cung Mệnh"
                  profileId={activeProfileId ?? undefined}
                  chartId={panelChart.chartId}
                  chart={panelChart}
                  palaceKey="menh"
                  targetYear={panelChart.annualLayer.targetYear}
                  buildContext={() => buildMenhPalaceContext(panelChart)}
                  postProcessText={(raw) =>
                    validateEightStepOutput(panelChart, raw, 'menh').sanitizedText
                  }
                  userRequest="Hãy luận giải chuyên sâu riêng Cung Mệnh theo đúng 6 bước chuẩn: (1) Tóm tắt nhanh & Định vị Đất cung (Bản Mệnh trên Đất & Đất Vòng Trường Sinh tại Mệnh); (2) Giải mã chi tiết từng sao bản cung; (3) Phân tích Tuần – Triệt tại cung; (4) Kết hợp Tam Phương Tứ Chính, Giáp Cung, Nhị Hợp & Đại Cách Cục; (5) Mạch Phi Tinh Tứ Hóa 2 chiều & Trục Quá Khứ – Hiện Tại – Vị Lai tại cung; (6) Cách ứng xử, Chế hóa & Hành động Thực tế."
                />
              )}

              {workspaceMode === 'report' && panelChart && (
                <AdvancedReportView
                  chart={panelChart}
                  profileId={activeProfileId ?? undefined}
                  onJumpToPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'temporal' && panelChart && (
                <TemporalAnalysisView
                  chart={panelChart}
                  profileId={activeProfileId ?? undefined}
                  onChangeTargetYear={setExactTargetYear}
                  onChangeTargetLunarMonth={setExactTargetLunarMonth}
                  onSwitchCandidateHour={(repHour) => {
                    if (!activeInput) return;
                    setActiveInput({ ...activeInput, hour: repHour, minute: 0 });
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'journal' && panelChart && (
                <LifeEventJournalView
                  chart={panelChart}
                  profileId={activeProfileId ?? undefined}
                  onApplyBirthHour={(nextInput, notice) => {
                    setActiveInput(nextInput);
                    setSavedNotice(notice);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'almanac' && panelChart && (
                <DailyPersonalizedAlmanacView
                  chart={panelChart}
                  onSelectPalace={(key) => {
                    handleSelectPalace(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'bazi' && panelChart && (
                <BaZiSynthesisView chart={panelChart} profileId={activeProfileId ?? undefined} />
              )}

              {workspaceMode === 'hopban' && panelChart && (
                <CompatibilityHubView
                  chartA={panelChart}
                  savedProfiles={profiles}
                  activeProfileId={activeProfileId}
                />
              )}

              {workspaceMode === 'trachnhat' && panelChart && (
                <TrachNhatView chart={panelChart} profileId={activeProfileId ?? undefined} />
              )}

              {workspaceMode === 'encyclopedia' && panelChart && (
                <StarEncyclopediaView defaultSchool={panelChart.ruleConfig.brightnessTable} />
              )}
            </Suspense>
          </div>
        </>
      )}

      {/* Slide-Over Profile Drawer (replaces fixed 270px left sidebar, restores ~240px horizontal space) */}
      {profileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hồ sơ lá số đã lưu"
          className="fixed inset-0 z-[75] flex bg-black/50 backdrop-blur-[2px]"
          onClick={() => setProfileDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[100dvh] w-[min(340px,90vw)] flex-col border-r border-border-gold bg-card shadow-2xl safe-pt safe-pb"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-foreground">
                <FolderOpen className="size-4 text-gold-soft" />
                Hồ Sơ Đã Lưu ({profiles.length})
              </span>
              <button
                type="button"
                onClick={() => setProfileDrawerOpen(false)}
                aria-label="Đóng danh sách hồ sơ"
                className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-card-soft text-foreground hover:border-gold"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="border-b border-border/70 p-3 space-y-2">
              <Button
                size="sm"
                onClick={() => {
                  setEditingProfileId(null);
                  setActiveInput(null);
                  persistActiveId(null);
                  setCandidateHours(null);
                  setIsFormOpen(true);
                  setProfileDrawerOpen(false);
                  setSavedNotice(null);
                }}
                className="min-h-[44px] w-full justify-start bg-primary text-xs font-semibold text-primary-foreground"
              >
                <Plus className="mr-1.5 size-4" />
                Lập lá số mới
              </Button>
              {activeChart && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void handleSaveCurrent();
                    setProfileDrawerOpen(false);
                  }}
                  className="min-h-[40px] w-full justify-start text-xs"
                >
                  <Save className="mr-1.5 size-3.5 text-gold-soft" />
                  Lưu đồng bộ lá số đang mở
                </Button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {profiles.length === 0 ? (
                <p className="m-0 rounded-xl border border-dashed border-border p-3.5 text-xs text-muted-foreground">
                  Chưa có hồ sơ nào. Lập lá số để hệ thống tự động lưu đầy đủ thông tin và đồng bộ lịch sử trên thiết bị này.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {profiles.map((prof) => {
                    const isActive = activeProfileId === prof.id && !isFormOpen;
                    return (
                      <div
                        key={prof.id}
                        className={cn(
                          'flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-xs transition-colors',
                          isActive
                            ? 'border-gold bg-accent/65 font-semibold'
                            : 'border-border bg-card-soft/50 hover:border-gold',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectProfileQuick(prof)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate font-semibold text-foreground">{prof.label}</div>
                          {prof.summary && (
                            <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                              {prof.summary.canChiYear} · {prof.summary.cucName}
                            </div>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={`Chỉnh sửa hồ sơ ${prof.label}`}
                          title="Chỉnh sửa đầy đủ thông tin hồ sơ"
                          onClick={() => {
                            handleStartEditProfile(prof);
                            setProfileDrawerOpen(false);
                          }}
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-gold-soft"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Xóa hồ sơ ${prof.label}`}
                          title="Xóa hồ sơ"
                          onClick={() => void handleDeleteProfile(prof.id)}
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        chart={activeChart}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onSelectPalace={(key) => {
          setWorkspaceMode('studio');
          handleSelectPalace(key);
        }}
        onChangeTargetYear={activeChart ? setExactTargetYear : undefined}
        onPrevYear={activeChart ? () => updateTargetYear(-1) : undefined}
        onNextYear={activeChart ? () => updateTargetYear(1) : undefined}
        onToday={activeChart ? jumpToToday : undefined}
        onOpenScorePanel={activeChart ? () => setWorkspaceMode('scores') : undefined}
        onFocusChat={activeChart ? handleFocusChat : undefined}
        onSelectProfile={handleSelectProfileQuick}
        onNavigateAppPage={onNavigateAppPage}
      />

      <KeyboardShortcutsHelpModal
        open={shortcutsHelpOpen}
        onClose={() => setShortcutsHelpOpen(false)}
      />

      {fullReportPrintOpen && activeChart && (
        <Suspense fallback={null}>
          <FullReportPrintModal
            chart={activeChart}
            aspectOptions={activeAspectExportOptions}
            onClose={() => setFullReportPrintOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default ZiWeiWorkspacePage;
