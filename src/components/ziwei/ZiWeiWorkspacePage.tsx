import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Command,
  Compass,
  Download,
  FileText,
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
  Star,
  Sun,
  Trash2,
  UserCheck,
  Users,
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
import { NatalChartGrid, type ChartDisplayOptions } from './NatalChartGrid';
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
  const [profiles, setProfiles] = useState<StoredProfileRecord[]>(() => listProfilesSync());
  const [sidebarOpen, setSidebarOpen] = useState(true);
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
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false);
  const [fullReportPrintOpen, setFullReportPrintOpen] = useState(false);
  const [chatFocusSignal, setChatFocusSignal] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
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

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(ev.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportMenuOpen]);

  const [displayOptions, setDisplayOptions] = useState<ChartDisplayOptions>({
    showLinks: true,
    showMinorStars: true,
    showSixHarmony: false,
    showFlanking: false,
    showAnnualLayer: true,
    showTuHoaBadges: true,
    showMajorPeriodLayer: true,
    showAnnualPalaceLayer: true,
    showMinorLimitLayer: true,
    showLunarMonthLayer: true,
    showFlyingStarsLayer: false,
    zoomScale: 1,
  });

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
      setActiveInput(updated);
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
      setActiveInput(updated);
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
      setActiveInput(updated);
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
      setActiveInput(updated);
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
    setActiveInput(updated);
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
        setActiveInput({ ...activeInput, hour: base.hour, minute: base.minute });
        setHourCompareBase(null);
        return;
      }
      const baseBranch = hourToBranchIndex(base.hour);
      const targetBranch = (baseBranch + offsetCanhGio + 12) % 12;
      const canhInfo = CANH_GIO_LIST.find((c) => c.branchIdx === targetBranch);
      const nextHour = canhInfo ? canhInfo.representativeHour : (base.hour + offsetCanhGio * 2 + 24) % 24;
      setActiveInput({ ...activeInput, hour: nextHour, minute: 0 });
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
      setActiveInput(updated);
      setSelectedStar(null);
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
    setActiveInput(prof.input);
    setHourCompareBase(null);
    setIsFormOpen(false);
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
    setDisplayOptions((prev) => {
      if (layer === 'major') return { ...prev, showMajorPeriodLayer: !prev.showMajorPeriodLayer };
      if (layer === 'annual') return { ...prev, showAnnualPalaceLayer: !prev.showAnnualPalaceLayer };
      if (layer === 'minor') return { ...prev, showMinorLimitLayer: !prev.showMinorLimitLayer };
      if (layer === 'monthly') return { ...prev, showLunarMonthLayer: !prev.showLunarMonthLayer };
      return { ...prev, showFlyingStarsLayer: !prev.showFlyingStarsLayer };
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

  const quickYearChips = useMemo(
    () => [
      vnNow.viewYear - 1,
      vnNow.viewYear,
      vnNow.viewYear + 1,
      vnNow.viewYear + 2,
      vnNow.viewYear + 3,
    ],
    [vnNow.viewYear],
  );

  const editingProfile = editingProfileId
    ? profiles.find((p) => p.id === editingProfileId) ?? null
    : null;

  return (
    <div className="fade-in mx-auto w-[min(1440px,calc(100%-24px))] py-6 md:py-8">
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Collapsible Left Sidebar: Full CRUD Profiles synced via IndexedDB */}
        <aside
          className={cn(
            'oriental-card shrink-0 transition-all',
            sidebarOpen ? 'w-full lg:w-[270px]' : 'w-full lg:w-[52px]',
          )}
        >
          <div className="flex items-center justify-between border-b border-border p-3">
            {sidebarOpen && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
                <History className="size-3.5" />
                Hồ Sơ Đã Lưu ({profiles.length})
              </span>
            )}
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Thu gọn thanh bên' : 'Mở rộng thanh bên'}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-card-soft hover:text-foreground"
            >
              {sidebarOpen ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
          </div>

          {sidebarOpen && (
            <div className="space-y-3 p-3">
              <Button
                size="sm"
                onClick={() => {
                  setEditingProfileId(null);
                  setActiveInput(null);
                  persistActiveId(null);
                  setCandidateHours(null);
                  setIsFormOpen(true);
                  setSavedNotice(null);
                }}
                className="w-full justify-start bg-primary text-xs text-primary-foreground"
              >
                <Plus className="mr-1.5 size-3.5" />
                Lập lá số mới
              </Button>

              {profiles.length === 0 ? (
                <p className="m-0 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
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
                          'flex items-center justify-between gap-1 rounded-xl border px-2.5 py-2 text-xs transition-colors',
                          isActive
                            ? 'border-gold bg-accent/65 font-semibold'
                            : 'border-border bg-card-soft/50 hover:border-gold',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            persistActiveId(prof.id);
                            setEditingProfileId(null);
                            setActiveInput(prof.input);
                            setIsFormOpen(false);
                            setCandidateHours(null);
                            setSelectedPalaceKey('menh');
                            setSelectedStar(null);
                            setSavedNotice(null);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate font-medium text-foreground">{prof.label}</div>
                          {prof.summary && (
                            <div className="truncate text-[10px] text-muted-foreground">
                              {prof.summary.canChiYear} · {prof.summary.cucName}
                            </div>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={`Chỉnh sửa hồ sơ ${prof.label}`}
                          title="Chỉnh sửa đầy đủ thông tin hồ sơ"
                          onClick={() => handleStartEditProfile(prof)}
                          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-card hover:text-gold-soft"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Xóa hồ sơ ${prof.label}`}
                          title="Xóa hồ sơ"
                          onClick={() => void handleDeleteProfile(prof.id)}
                          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-card hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Main Workspace Area */}
        <div className="min-w-0 flex-1 space-y-5">
          {isFormOpen || !activeChart ? (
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
          ) : (
            <>
              {/* Chart Studio Toolbar — Clear Hierarchy: 1 Primary CTA + Secondary Edit + Compact Export Menu */}
              <div className="oriental-card flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => void handleSaveCurrent()}
                    className="min-h-[44px] bg-primary text-xs text-primary-foreground"
                  >
                    <Save className="mr-1.5 size-3.5" />
                    {savedNotice ? 'Đã lưu đồng bộ' : 'Lưu hồ sơ'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingProfileId(activeProfileId);
                      setIsFormOpen(true);
                    }}
                    className="min-h-[44px] text-xs"
                  >
                    <Pencil className="mr-1.5 size-3.5 text-gold-soft" />
                    Sửa thông tin sinh
                  </Button>

                  {/* Grouped Secondary Export & Print Menu */}
                  <div ref={exportMenuRef} className="relative">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-expanded={exportMenuOpen}
                      aria-haspopup="menu"
                      onClick={() => setExportMenuOpen((v) => !v)}
                      className="min-h-[44px] text-xs"
                    >
                      <Download className="mr-1.5 size-3.5" />
                      Xuất &amp; In
                      <ChevronDown className="ml-1 size-3.5 opacity-70" />
                    </Button>

                    {exportMenuOpen && (
                      <div
                        role="menu"
                        className="absolute left-0 top-[calc(100%+6px)] z-40 w-56 rounded-xl border border-border-gold bg-card p-1.5 shadow-xl"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setExportMenuOpen(false);
                            void exportZiWeiChartPng(activeChart);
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
                                { label: 'Cung Mệnh', value: `${menhP?.stem || ''} ${menhP?.branch || ''} · ${menhMajors}` },
                                { label: 'Thân Cư', value: activeChart.thanCuPalaceName },
                                { label: 'Mệnh / Thân Chủ', value: `${activeChart.menhChu} / ${activeChart.thanChu}` },
                                { label: 'Năm Luận Giải', value: `${activeChart.annualLayer.targetYear} (${activeChart.annualLayer.lunarAge} tuổi âm)` },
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
                        <div className="my-1 border-t border-border/70" />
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

                  {/* Quick Profile Switcher Dropdown (1-tap on mobile & collapsed sidebar) */}
                  {profiles.length > 0 && (
                    <select
                      aria-label="Chuyển nhanh hồ sơ đã lưu"
                      value={activeProfileId ?? ''}
                      onChange={(e) => {
                        const found = profiles.find((p) => p.id === e.target.value);
                        if (found) handleSelectProfileQuick(found);
                      }}
                      className="min-h-[44px] max-w-[190px] truncate rounded-lg border border-border-gold bg-card px-2.5 text-xs font-semibold text-foreground"
                    >
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setCommandPaletteOpen(true)}
                    className="min-h-[44px] text-xs"
                    title="Mở Bảng Lệnh Nhanh (Ctrl+K / ⌘K)"
                  >
                    <Command className="mr-1.5 size-3.5 text-primary" />
                    Lệnh nhanh
                    <kbd className="ml-1.5 hidden rounded border border-border bg-card-soft px-1 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
                      ⌘K
                    </kbd>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShortcutsHelpOpen(true)}
                    aria-label="Xem danh sách phím tắt"
                    title="Danh sách phím tắt (?)"
                    className="min-h-[44px] min-w-[44px] px-2.5 text-xs"
                  >
                    <Keyboard className="size-3.5" />
                  </Button>
                </div>

                {/* Display toggles + Zoom + Fullscreen + Validator Status */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {activeChart.validationReport && (
                    <span
                      title={`Kiểm định tự động: ${
                        activeChart.validationReport.overallStatus === 'PASS'
                          ? 'Đạt chuẩn'
                          : activeChart.validationReport.overallStatus === 'WARNING'
                            ? 'Lưu ý quy ước'
                            : 'Cần kiểm tra'
                      } (${activeChart.validationReport.totalChecksRun} tiêu chí)`}
                      className="inline-flex items-center gap-1 rounded-lg border border-border-gold bg-accent px-2 py-1.5 text-[11px] font-semibold text-gold-soft"
                    >
                      <ShieldCheck className="size-3.5" />
                      {activeChart.validationReport.overallStatus === 'PASS'
                        ? 'Đạt chuẩn'
                        : activeChart.validationReport.overallStatus === 'WARNING'
                          ? 'Lưu ý quy ước'
                          : 'Cần kiểm tra'}
                    </span>
                  )}
                  <div
                    role="group"
                    aria-label="Chọn trường phái độ sáng & Tứ Hóa"
                    className="inline-flex items-center rounded-lg border border-border-gold bg-card p-0.5 text-[11px]"
                    title="Chuyển đổi trường phái (tự động đồng bộ bảng Miếu/Vượng/Đắc/Bình/Hãm, Tứ Hóa và Hỏa/Linh)"
                  >
                    <button
                      type="button"
                      onClick={() => handleSwitchSchoolPreset('nam_phai')}
                      aria-pressed={activeChart.ruleConfig.brightnessTable === 'nam_phai'}
                      className={cn(
                        'rounded-md px-2 py-1 font-semibold transition-colors',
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
                        'rounded-md px-2 py-1 font-semibold transition-colors',
                        activeChart.ruleConfig.brightnessTable === 'toan_thu'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Toàn Thư
                    </button>
                  </div>
                  {(
                    [
                      { key: 'showLinks', label: 'Đường liên kết' },
                      { key: 'showMinorStars', label: 'Phụ tinh' },
                      { key: 'showTuHoaBadges', label: 'Tứ Hóa' },
                      { key: 'showSixHarmony', label: 'Nhị hợp' },
                      { key: 'showAnnualLayer', label: 'Sao lưu' },
                    ] as const
                  ).map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setDisplayOptions((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                        displayOptions[key]
                          ? 'border-gold bg-accent text-foreground font-semibold'
                          : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                  <div className="inline-flex items-center rounded-lg border border-border bg-card">
                    <button
                      type="button"
                      aria-label="Thu nhỏ lá số"
                      onClick={() =>
                        setDisplayOptions((prev) => ({
                          ...prev,
                          zoomScale: Math.max(0.85, Number(((prev.zoomScale ?? 1) - 0.05).toFixed(2))),
                        }))
                      }
                      className="p-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <ZoomOut className="size-3.5" />
                    </button>
                    <span className="px-1 font-mono text-[11px] text-muted-foreground">
                      {Math.round((displayOptions.zoomScale ?? 1) * 100)}%
                    </span>
                    <button
                      type="button"
                      aria-label="Phóng to lá số"
                      onClick={() =>
                        setDisplayOptions((prev) => ({
                          ...prev,
                          zoomScale: Math.min(1.15, Number(((prev.zoomScale ?? 1) + 0.05).toFixed(2))),
                        }))
                      }
                      className="p-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <ZoomIn className="size-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={fullscreenChart ? 'Thu gọn khung lá số' : 'Mở rộng lá số toàn chiều ngang'}
                    onClick={() => setFullscreenChart((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1.5 text-xs font-medium text-muted-foreground hover:border-gold hover:text-foreground"
                  >
                    {fullscreenChart ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                  </button>
                </div>
              </div>

              {/* Sticky 1-Tap Multi-Year Temporal Bar + Quick Birth-Hour Verifier */}
              <div className="sticky top-14 z-20 rounded-xl border border-border-gold/80 bg-card/95 px-3 py-2.5 shadow-sm backdrop-blur-sm">
                <div className="flex flex-col gap-2 text-xs lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
                  {/* Year steppers + 5 dynamic chips + full lifespan dropdown (smooth horizontal scroll on Tablet/Mobile) */}
                  <div className="toolbar-scroll-x items-center gap-1.5 lg:flex-wrap">
                    <div className="inline-flex shrink-0 items-center rounded-lg border border-border bg-card-soft">
                      <button
                        type="button"
                        onClick={() => updateTargetYear(-1)}
                        aria-label="Lùi 1 năm xem hạn"
                        title="Lùi 1 năm ([)"
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-l-lg px-2 font-bold text-foreground hover:bg-accent"
                      >
                        ←
                      </button>
                      <select
                        aria-label="Chọn bất kỳ năm xem hạn"
                        value={activeChart.annualLayer.targetYear}
                        onChange={(e) => setExactTargetYear(Number(e.target.value))}
                        className="min-h-[40px] w-auto border-0 bg-transparent px-2 py-0 text-xs font-bold text-primary outline-none"
                      >
                        {Array.from(
                          { length: lifespanBounds.maxYear - lifespanBounds.minYear + 1 },
                          (_, i) => lifespanBounds.minYear + i,
                        ).map((yr) => {
                          const age = yr - activeChart.lunarDate.year + 1;
                          return (
                            <option key={yr} value={yr}>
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
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-r-lg px-2 font-bold text-foreground hover:bg-accent"
                      >
                        →
                      </button>
                    </div>

                    {/* 5 Dynamic Year Chips around current Vietnam year */}
                    <div className="hidden shrink-0 items-center gap-1 md:flex">
                      {quickYearChips.map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setExactTargetYear(yr)}
                          className={cn(
                            'min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-semibold transition-colors',
                            activeChart.annualLayer.targetYear === yr
                              ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                              : 'border-border bg-card-soft/60 text-muted-foreground hover:border-gold hover:text-foreground',
                          )}
                        >
                          {yr}
                        </button>
                      ))}
                    </div>

                    {/* Lunar Month selector with Ngũ Hổ Độn Can Chi */}
                    <select
                      aria-label="Chọn Tháng Âm lịch xem hạn"
                      value={activeChart.annualLayer.targetLunarMonth}
                      onChange={(e) => setExactTargetLunarMonth(Number(e.target.value))}
                      className="min-h-[40px] w-auto shrink-0 rounded-lg border border-border bg-card-soft px-2 py-0 text-xs font-semibold text-foreground"
                    >
                      {Array.from({ length: 12 }, (_, idx) => {
                        const m = idx + 1;
                        const branchIdx = (m + 1) % 12;
                        const pillar = getMonthPillarFromBranch(
                          activeChart.annualLayer.yearPillar.stemIdx,
                          branchIdx,
                        );
                        return (
                          <option key={m} value={m}>
                            Tháng {m} ÂL · {pillar.label}
                          </option>
                        );
                      })}
                    </select>

                    <button
                      type="button"
                      onClick={jumpToToday}
                      title="Quay về Năm & Tháng hiện tại (T)"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-border-gold bg-accent/60 px-2.5 text-[11px] font-semibold text-foreground hover:bg-primary hover:text-primary-foreground"
                    >
                      <RotateCcw className="size-3" />
                      Hôm nay
                    </button>
                  </div>

                  {/* Quick Birth-Hour Comparison (Giờ trước / Giờ chọn / Giờ sau) */}
                  {activeInput && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <Clock className="size-3 text-gold-soft" />
                        Khảo giờ:
                      </span>
                      <button
                        type="button"
                        onClick={() => shiftBirthHourQuick(-1)}
                        className="min-h-[34px] rounded-lg border border-border bg-card-soft px-2 text-[11px] font-medium text-foreground hover:border-gold"
                        title="So sánh nhanh canh giờ sinh liền trước"
                      >
                        ← Giờ trước
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftBirthHourQuick(0)}
                        className={cn(
                          'min-h-[34px] rounded-lg border px-2 text-[11px] font-semibold',
                          hourCompareBase
                            ? 'border-cinnabar/50 bg-cinnabar-soft/40 text-cinnabar-text'
                            : 'border-border-gold bg-accent/60 text-foreground',
                        )}
                        title="Quay lại giờ sinh gốc đã nhập"
                      >
                        Giờ {activeChart.pillars.hour.branch}
                        {hourCompareBase ? ' (Về gốc)' : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftBirthHourQuick(1)}
                        className="min-h-[34px] rounded-lg border border-border bg-card-soft px-2 text-[11px] font-medium text-foreground hover:border-gold"
                        title="So sánh nhanh canh giờ sinh liền sau"
                      >
                        Giờ sau →
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {savedNotice && (
                <div className="rounded-xl border border-border-gold bg-accent/55 px-3.5 py-2 text-xs font-medium text-foreground">
                  {savedNotice}
                </div>
              )}

              {/* Birth Time Candidates Switcher */}
              {candidateHours && candidateHours.length > 1 && activeInput && (
                <div className="oriental-card-gold space-y-2 p-3.5 text-xs">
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
                          onClick={() => setActiveInput({ ...activeInput, hour: repHour, minute: 0 })}
                          className={cn(
                            'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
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

              {/* Separated Studio Navigation Bar (smooth horizontal scroll on Tablet/Mobile, wrapped cleanly on Desktop) */}
              <div className="toolbar-scroll-x gap-1.5 rounded-xl border border-border bg-card-soft/60 p-1.5 xl:flex-wrap">
                {(
                  [
                    { id: 'studio', label: 'Lá Số 12 Cung', icon: LayoutGrid },
                    { id: 'scores', label: 'Chấm Điểm Lá Số', icon: Award },
                    { id: 'three_eras', label: 'Quá Khứ · Hiện Tại · Vị Lai', icon: History },
                    { id: 'journal', label: 'Sổ Nghiệm Lý · Giờ Sinh', icon: BookMarked },
                    { id: 'almanac', label: 'Vận Khí Hôm Nay', icon: Sun },
                    { id: 'eight_step', label: 'Luận Giải 8 Bước · Nghiệm Lý', icon: Layers },
                    { id: 'overview', label: 'Tổng Quan Lá Số', icon: Compass },
                    { id: 'menh', label: 'Luận Cung Mệnh', icon: UserCheck },
                    { id: 'report', label: 'Báo Cáo 12 Cung · 12 Chương', icon: BookOpen },
                    { id: 'temporal', label: 'Vận Hạn · Đa Niên', icon: Calendar },
                    { id: 'bazi', label: 'Bát Tự & Hội Luận', icon: Scale },
                    { id: 'hopban', label: 'Trung Tâm Tương Hợp', icon: Users },
                    { id: 'trachnhat', label: 'Trạch Nhật', icon: CalendarCheck },
                    { id: 'encyclopedia', label: 'Bách Khoa Sao & Cách Cục', icon: Star },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setWorkspaceMode(mode.id)}
                    className={cn(
                      'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                      workspaceMode === mode.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:bg-card hover:text-foreground',
                    )}
                  >
                    <mode.icon className="size-3.5" />
                    {mode.label}
                  </button>
                ))}
              </div>

              {/* Active Workspace View */}
              {workspaceMode === 'studio' && (
                <div
                  className={cn(
                    'grid grid-cols-1 gap-5',
                    !fullscreenChart && 'xl:grid-cols-[1.42fr_0.98fr] xl:items-start',
                  )}
                >
                  <div className={cn(!fullscreenChart && 'xl:sticky xl:top-[116px] xl:self-start')}>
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
                    />
                  </div>

                  {/* Desktop & Tablet (>= 768px): Independent-scroll Split-View PalaceInspector */}
                  {!isMobileViewport ? (
                    <div
                      className={cn(
                        !fullscreenChart && 'xl:max-h-[calc(100dvh-132px)] xl:overflow-y-auto xl:pr-1',
                      )}
                    >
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
                  ) : (
                    /* Mobile (< 768px): Quick 1-Tap Trigger Card + Smooth Bottom Sheet Full-Height Drawer */
                    <div className="space-y-3">
                      <div className="oriental-card-gold flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-gold-soft uppercase">
                            Cung đang chọn
                          </div>
                          <div className="truncate font-heading text-base font-bold text-foreground">
                            Cung {activeChart.palaces.find((p) => p.palaceKey === selectedPalaceKey)?.palaceName ?? 'Mệnh'}
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setMobileInspectorOpen(true)}
                          className="min-h-[44px] shrink-0 bg-primary px-4 text-xs font-semibold text-primary-foreground"
                        >
                          Mở Luận Giải &amp; Hỏi Đáp
                        </Button>
                      </div>

                      {mobileInspectorOpen && (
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
                            <div className="mx-auto mt-2 mb-1 h-1.5 w-12 shrink-0 rounded-full bg-border-gold/70" aria-hidden="true" />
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
                </div>
              )}

              <Suspense fallback={<WorkspacePanelFallback />}>
              {/* OVERALL SCORE RADAR & 12-PALACE RANKING */}
              {workspaceMode === 'scores' && (
                <ChartScoreOverview
                  chart={activeChart}
                  selectedPalaceKey={selectedPalaceKey}
                  onSelectPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {/* THREE-ERA TIMELINE: QUÁ KHỨ · HIỆN TẠI · VỊ LAI */}
              {workspaceMode === 'three_eras' && (
                <ThreeEraTimelineView
                  chart={activeChart}
                  onSelectYear={(year) => {
                    setExactTargetYear(year);
                  }}
                  onJumpToPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {/* GUIDED 8-STEP INTERPRETATION & PAST-EVENT VERIFICATION */}
              {workspaceMode === 'eight_step' && (
                <EightStepInterpretationView
                  chart={activeChart}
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

              {/* DEDICATED FUNCTION 1: TỔNG QUAN TOÀN LÁ SỐ (8 MỤC CHUẨN) */}
              {workspaceMode === 'overview' && (
                <ModuleAiAdvisor
                  mode="chart_overview"
                  scopeId={activeChart.chartId}
                  subKey="full_chart_overview"
                  title={`Tổng Quan & Nền Tảng Toàn Lá Số — ${activeChart.input.fullName || 'Mệnh chủ'}`}
                  subtitle="Luận giải trọn vẹn 8 mục cố định: Khung nền Âm Dương – Mệnh Cục – Đất Mệnh, Chủ Mệnh/Thân & An Thân, Lai Nhân Cung, Cân Lượng, Tuần–Triệt toàn bàn, Kết hợp 12 cung & Điểm số, Quá Khứ – Hiện Tại – Vị Lai và Định hướng tổng thể."
                  buttonLabel="Luận Tổng Quan Toàn Lá Số"
                  profileId={activeProfileId ?? undefined}
                  chartId={activeChart.chartId}
                  chart={activeChart}
                  targetYear={activeChart.annualLayer.targetYear}
                  buildContext={() => buildChartOverviewContext(activeChart)}
                  postProcessText={(raw) => validateEightStepOutput(activeChart, raw).sanitizedText}
                  userRequest="Hãy viết bài Tổng Quan & Nền Tảng Toàn Lá Số theo đúng trình tự 8 mục cố định: (1) Khung Nền Bản Mệnh (Âm Dương Thuận/Nghịch lý, Mệnh–Cục, Mệnh trên Đất); (2) Chủ Mệnh, Chủ Thân & Cung An Thân; (3) Lai Nhân Cung & Gốc Nghiệp Duyên Tứ Hóa; (4) Cân Lượng Viên Thiên Cang; (5) Bức Tranh Tuần – Triệt Toàn Bàn; (6) Tổng Hợp Kết Hợp 12 Cung, Tam Phương Tứ Chính & Bản Đồ Phi Tinh; (7) Luận Giải Quá Khứ – Hiện Tại – Vị Lai; (8) Định Hướng Tổng Thể & Chiến Lược Ứng Xử."
                />
              )}

              {/* DEDICATED FUNCTION 2: LUẬN CHUYÊN SÂU CUNG MỆNH (6 BƯỚC CHUẨN) */}
              {workspaceMode === 'menh' && (
                <ModuleAiAdvisor
                  mode="menh_palace"
                  scopeId={activeChart.chartId}
                  subKey="menh"
                  title={`Luận Chuyên Sâu Cung Mệnh — ${activeChart.input.fullName || 'Mệnh chủ'}`}
                  subtitle="Đào sâu riêng Cung Mệnh theo đúng 6 bước chuẩn: Tóm tắt & Định vị Đất Trường Sinh, Giải mã từng sao bản cung, Phân tích Tuần–Triệt, Tam phương tứ chính – Giáp – Nhị hợp – Lục hại, Mạch Phi Hóa & Quá Khứ – Hiện Tại – Vị Lai, và Cách chế hóa."
                  buttonLabel="Luận Chuyên Sâu Cung Mệnh"
                  profileId={activeProfileId ?? undefined}
                  chartId={activeChart.chartId}
                  chart={activeChart}
                  palaceKey="menh"
                  targetYear={activeChart.annualLayer.targetYear}
                  buildContext={() => buildMenhPalaceContext(activeChart)}
                  postProcessText={(raw) =>
                    validateEightStepOutput(activeChart, raw, 'menh').sanitizedText
                  }
                  userRequest="Hãy luận giải chuyên sâu riêng Cung Mệnh theo đúng 6 bước chuẩn: (1) Tóm tắt nhanh & Định vị Đất cung (Bản Mệnh trên Đất & Đất Vòng Trường Sinh tại Mệnh); (2) Giải mã chi tiết từng sao bản cung; (3) Phân tích Tuần – Triệt tại cung; (4) Kết hợp Tam Phương Tứ Chính, Giáp Cung, Nhị Hợp & Đại Cách Cục; (5) Mạch Phi Tinh Tứ Hóa 2 chiều & Trục Quá Khứ – Hiện Tại – Vị Lai tại cung; (6) Cách ứng xử, Chế hóa & Hành động Thực tế."
                />
              )}

              {workspaceMode === 'report' && (
                <AdvancedReportView
                  chart={activeChart}
                  profileId={activeProfileId ?? undefined}
                  onJumpToPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'temporal' && (
                <TemporalAnalysisView
                  chart={activeChart}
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

              {workspaceMode === 'journal' && (
                <LifeEventJournalView
                  chart={activeChart}
                  profileId={activeProfileId ?? undefined}
                  onApplyBirthHour={(nextInput, notice) => {
                    setActiveInput(nextInput);
                    setSavedNotice(notice);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'almanac' && (
                <DailyPersonalizedAlmanacView
                  chart={activeChart}
                  onSelectPalace={(key) => {
                    handleSelectPalace(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'bazi' && (
                <BaZiSynthesisView chart={activeChart} profileId={activeProfileId ?? undefined} />
              )}

              {workspaceMode === 'hopban' && (
                <CompatibilityHubView
                  chartA={activeChart}
                  savedProfiles={profiles}
                  activeProfileId={activeProfileId}
                />
              )}

              {workspaceMode === 'trachnhat' && (
                <TrachNhatView chart={activeChart} profileId={activeProfileId ?? undefined} />
              )}

              {workspaceMode === 'encyclopedia' && (
                <StarEncyclopediaView defaultSchool={activeChart.ruleConfig.brightnessTable} />
              )}
              </Suspense>
            </>
          )}
        </div>
      </div>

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
            onClose={() => setFullReportPrintOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default ZiWeiWorkspacePage;
