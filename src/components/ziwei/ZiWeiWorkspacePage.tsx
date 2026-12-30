import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileText,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  Printer,
  Save,
  Scale,
  ShieldCheck,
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
  validateEightStepOutput,
  type PalaceKey,
  type PlacedStar,
  type ZiWeiChart,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import { CANH_GIO_LIST } from '@/lib/calendar';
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
const HopBanView = lazy(() =>
  import('./HopBanView').then((m) => ({ default: m.HopBanView })),
);
const TrachNhatView = lazy(() =>
  import('./TrachNhatView').then((m) => ({ default: m.TrachNhatView })),
);
const EightStepInterpretationView = lazy(() =>
  import('./EightStepInterpretationView').then((m) => ({
    default: m.EightStepInterpretationView,
  })),
);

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
  | 'eight_step'
  | 'overview'
  | 'menh'
  | 'report'
  | 'temporal'
  | 'bazi'
  | 'hopban'
  | 'trachnhat';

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

const ZiWeiWorkspacePage: React.FC = () => {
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
  const [selectedPalaceKey, setSelectedPalaceKey] = useState<PalaceKey>('menh');
  const [selectedStar, setSelectedStar] = useState<PlacedStar | null>(null);
  const [fullscreenChart, setFullscreenChart] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('studio');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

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

  const updateTargetYear = (delta: number) => {
    if (!activeInput) return;
    const currentYear = activeInput.targetYear ?? new Date().getFullYear();
    const updated = { ...activeInput, targetYear: currentYear + delta };
    setActiveInput(updated);
    if (activeProfileId) {
      const compiled = calculateZiWeiChart(updated);
      void upsertProfile({
        existingId: activeProfileId,
        input: updated,
        summary: buildProfileSummary(compiled),
      });
    }
  };

  const setExactTargetYear = (year: number) => {
    if (!activeInput) return;
    const updated = { ...activeInput, targetYear: year };
    setActiveInput(updated);
    if (activeProfileId) {
      const compiled = calculateZiWeiChart(updated);
      void upsertProfile({
        existingId: activeProfileId,
        input: updated,
        summary: buildProfileSummary(compiled),
      });
    }
  };

  const setExactTargetLunarMonth = (month: number) => {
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
  };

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
                            window.print();
                          }}
                          className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent"
                        >
                          <Printer className="size-3.5 text-muted-foreground" />
                          In trang / Xuất PDF
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border bg-card-soft px-2 py-1 text-xs">
                    <span className="text-muted-foreground">Năm:</span>
                    <button
                      type="button"
                      onClick={() => updateTargetYear(-1)}
                      aria-label="Năm trước"
                      className="min-h-[32px] min-w-[32px] rounded px-1.5 font-bold hover:bg-card"
                    >
                      −
                    </button>
                    <strong className="px-1">{activeChart.annualLayer.targetYear}</strong>
                    <button
                      type="button"
                      onClick={() => updateTargetYear(1)}
                      aria-label="Năm sau"
                      className="min-h-[32px] min-w-[32px] rounded px-1.5 font-bold hover:bg-card"
                    >
                      +
                    </button>
                    {activeChart.annualLayer.targetYear !== 2027 && (
                      <button
                        type="button"
                        onClick={() => setExactTargetYear(2027)}
                        className="ml-1 rounded border border-border-gold bg-accent px-2 py-1 text-[11px] font-semibold text-gold-soft hover:bg-primary hover:text-primary-foreground"
                        title="Chuyển nhanh sang vận hạn năm 2027"
                      >
                        2027
                      </button>
                    )}
                  </div>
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

              {/* 10-Tab Separated Studio Navigation Bar */}
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card-soft/60 p-1.5">
                {(
                  [
                    { id: 'studio', label: 'Lá Số 12 Cung', icon: LayoutGrid },
                    { id: 'scores', label: 'Chấm Điểm Lá Số', icon: Award },
                    { id: 'eight_step', label: 'Luận Giải 8 Bước · Nghiệm Lý', icon: Layers },
                    { id: 'overview', label: 'Tổng Quan Lá Số', icon: Compass },
                    { id: 'menh', label: 'Luận Cung Mệnh', icon: UserCheck },
                    { id: 'report', label: 'Báo Cáo 12 Cung · 12 Chương', icon: BookOpen },
                    { id: 'temporal', label: 'Vận Hạn · Đa Niên', icon: Calendar },
                    { id: 'bazi', label: 'Bát Tự & Hội Luận', icon: Scale },
                    { id: 'hopban', label: 'Hợp Bàn (2 Lá Số)', icon: Users },
                    { id: 'trachnhat', label: 'Trạch Nhật', icon: CalendarCheck },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setWorkspaceMode(mode.id)}
                    className={cn(
                      'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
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
                    !fullscreenChart && 'xl:grid-cols-[1.45fr_0.95fr]',
                  )}
                >
                  <NatalChartGrid
                    chart={activeChart}
                    selectedPalaceKey={selectedPalaceKey}
                    selectedStarId={selectedStar?.id ?? null}
                    onSelectPalace={handleSelectPalace}
                    onSelectStar={handleSelectStar}
                    options={displayOptions}
                    onChangeTargetYear={setExactTargetYear}
                    onChangeTargetLunarMonth={setExactTargetLunarMonth}
                    onUpdateDisplayOptions={setDisplayOptions}
                  />
                  <PalaceInspector
                    chart={activeChart}
                    profileId={activeProfileId ?? undefined}
                    selectedPalaceKey={selectedPalaceKey}
                    selectedStar={selectedStar}
                    onSelectPalace={handleSelectPalace}
                    onSelectStar={setSelectedStar}
                  />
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

              {/* DEDICATED FUNCTION 1: TỔNG QUAN TOÀN LÁ SỐ */}
              {workspaceMode === 'overview' && (
                <ModuleAiAdvisor
                  mode="chart_overview"
                  scopeId={activeChart.chartId}
                  subKey="full_chart_overview"
                  title={`Tổng Hợp Toàn Lá Số — ${activeChart.input.fullName || 'Mệnh chủ'}`}
                  subtitle="Tổng hợp toàn bàn theo 5 khối liên kết: Chân dung Mệnh – An Thân, Điểm sáng & Điểm yếu nhất, 6 trục đối cung kéo đẩy nhau, Bản đồ Điểm tụ Phi Tinh toàn bàn và Chiến lược vận hạn năm xem."
                  buttonLabel="Luận Tổng Hợp Toàn Lá Số"
                  profileId={activeProfileId ?? undefined}
                  chartId={activeChart.chartId}
                  chart={activeChart}
                  targetYear={activeChart.annualLayer.targetYear}
                  buildContext={() => buildChartOverviewContext(activeChart)}
                  postProcessText={(raw) => validateEightStepOutput(activeChart, raw).sanitizedText}
                  userRequest="Hãy viết bài Tổng hợp toàn bộ lá số theo đúng 5 khối liên kết mạch lạc: (1) Chân dung Cốt lõi & Trục Mệnh – An Thân; (2) Điểm Sáng Lớn Nhất & Điểm Cần Lưu Tâm Nhất trên Toàn Bàn; (3) Liên kết 3 cụm trục đời sống & 6 trục đối cung; (4) Bản đồ Nhân quả Phi Tinh Toàn Lá Số (điểm tụ Lộc/Khoa vs điểm tụ Kỵ); (5) Tổng hợp Vận hạn năm xem và 3–5 chiến lược hành động cụ thể."
                />
              )}

              {/* DEDICATED FUNCTION 2: LUẬN CHUYÊN SÂU CUNG MỆNH */}
              {workspaceMode === 'menh' && (
                <ModuleAiAdvisor
                  mode="menh_palace"
                  scopeId={activeChart.chartId}
                  subKey="menh"
                  title={`Luận Chuyên Sâu Cung Mệnh — ${activeChart.input.fullName || 'Mệnh chủ'}`}
                  subtitle="Đào sâu riêng vào Cung Mệnh theo đúng 5 khối chuẩn: Khí chất & Ngũ hành cung vị, Tam phương tứ chính – Giáp cung – Nhị hợp, Biểu hiện đời thực, Điểm sáng cứu giải & Chế hóa ứng tượng, và Phi Tinh Tứ Hóa từ Can bản cung."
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
                  userRequest="Hãy luận giải chuyên sâu riêng Cung Mệnh theo đúng 5 khối chuẩn: (1) Khí chất Bản cung, Ngũ hành & Nội lực; (2) Tam phương tứ chính, Giáp cung & Nhị hợp; (3) Biểu hiện Đời thực (vỏ ngoài vs nội tâm/thể lực, điểm mạnh, điểm yếu); (4) Điểm sáng Cứu giải & Phương pháp Chế hóa ứng tượng; (5) Phân tích Phi Tinh Tứ Hóa từ Can bản cung."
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

              {workspaceMode === 'bazi' && (
                <BaZiSynthesisView chart={activeChart} profileId={activeProfileId ?? undefined} />
              )}

              {workspaceMode === 'hopban' && (
                <HopBanView chartA={activeChart} profileId={activeProfileId ?? undefined} />
              )}

              {workspaceMode === 'trachnhat' && (
                <TrachNhatView chart={activeChart} profileId={activeProfileId ?? undefined} />
              )}
              </Suspense>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ZiWeiWorkspacePage;
