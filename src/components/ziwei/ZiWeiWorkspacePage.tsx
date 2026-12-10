import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  GitBranch,
  History,
  Image as ImageIcon,
  LayoutGrid,
  Plus,
  Printer,
  Save,
  Scale,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  buildFullNatalReport,
  calculateZiWeiChart,
  exportReportToMarkdown,
  type PalaceKey,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import { CANH_GIO_LIST } from '@/lib/calendar';
import {
  deleteBirthProfile,
  listBirthProfiles,
  saveBirthProfile,
  type SavedBirthProfile,
} from '@/lib/memory/birthProfiles';
import { NatalChartForm } from './NatalChartForm';
import { NatalChartGrid, type ChartDisplayOptions } from './NatalChartGrid';
import { PalaceInspector } from './PalaceInspector';
import { AdvancedReportView } from './AdvancedReportView';
import { TemporalAnalysisView } from './TemporalAnalysisView';
import { BaZiSynthesisView } from './BaZiSynthesisView';
import { HopBanView } from './HopBanView';
import { TrachNhatView } from './TrachNhatView';
import { exportZiWeiChartPng } from '@/utils/export/exportZiWeiPng';
import { cn } from '@/lib/utils';

type WorkspaceMode = 'studio' | 'report' | 'temporal' | 'bazi' | 'hopban' | 'trachnhat';

const ZiWeiWorkspacePage: React.FC = () => {
  const [profiles, setProfiles] = useState<SavedBirthProfile[]>(listBirthProfiles);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeInput, setActiveInput] = useState<ZiWeiChartInput | null>(null);
  const [candidateHours, setCandidateHours] = useState<number[] | null>(null);
  const [selectedPalaceKey, setSelectedPalaceKey] = useState<PalaceKey>('menh');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('studio');
  const [savedNotice, setSavedNotice] = useState(false);

  const [displayOptions, setDisplayOptions] = useState<ChartDisplayOptions>({
    showLinks: true,
    showMinorStars: true,
    showSixHarmony: false,
    showFlanking: false,
    showAnnualLayer: true,
  });

  const activeChart = useMemo(() => {
    if (!activeInput) return null;
    try {
      return calculateZiWeiChart(activeInput);
    } catch {
      return null;
    }
  }, [activeInput]);

  const handleCreateSubmit = (input: ZiWeiChartInput, candidates?: number[]) => {
    setActiveInput(input);
    setCandidateHours(candidates ?? null);
    setSelectedPalaceKey('menh');
    setSavedNotice(false);
  };

  const handleSaveCurrent = () => {
    if (!activeInput) return;
    saveBirthProfile(activeInput);
    setProfiles(listBirthProfiles());
    setSavedNotice(true);
  };

  const handleDeleteProfile = (id: string) => {
    deleteBirthProfile(id);
    setProfiles(listBirthProfiles());
  };

  const updateTargetYear = (delta: number) => {
    if (!activeInput) return;
    const currentYear = activeInput.targetYear ?? new Date().getFullYear();
    setActiveInput({ ...activeInput, targetYear: currentYear + delta });
  };

  const setExactTargetYear = (year: number) => {
    if (!activeInput) return;
    setActiveInput({ ...activeInput, targetYear: year });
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

  return (
    <div className="fade-in mx-auto w-[min(1440px,calc(100%-24px))] py-6 md:py-8">
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Collapsible Left Sidebar: Profiles & Quick Navigation */}
        <aside
          className={cn(
            'oriental-card shrink-0 transition-all',
            sidebarOpen ? 'w-full lg:w-[250px]' : 'w-full lg:w-[52px]',
          )}
        >
          <div className="flex items-center justify-between border-b border-border p-3">
            {sidebarOpen && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
                <History className="size-3.5" />
                Hồ Sơ Mệnh Chủ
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
                  setActiveInput(null);
                  setCandidateHours(null);
                }}
                className="w-full justify-start text-xs"
              >
                <Plus className="mr-1.5 size-3.5" />
                Lập lá số mới
              </Button>

              {profiles.length === 0 ? (
                <p className="m-0 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  Chưa có hồ sơ đã lưu. Lập lá số và bấm <strong>Lưu hồ sơ</strong> để đối chiếu lâu dài.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {profiles.map((prof) => (
                    <div
                      key={prof.id}
                      className="flex items-center justify-between gap-1 rounded-lg border border-border bg-card-soft/50 px-2.5 py-2 text-xs hover:border-gold"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInput(prof.input);
                          setCandidateHours(null);
                          setSelectedPalaceKey('menh');
                        }}
                        className="min-w-0 flex-1 truncate text-left font-medium text-foreground"
                      >
                        {prof.label}
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa hồ sơ ${prof.label}`}
                        onClick={() => handleDeleteProfile(prof.id)}
                        className="shrink-0 p-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Main Workspace Area */}
        <div className="min-w-0 flex-1 space-y-5">
          {!activeChart ? (
            <NatalChartForm onSubmit={handleCreateSubmit} />
          ) : (
            <>
              {/* Chart Studio Toolbar */}
              <div className="oriental-card flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveInput(null)}
                    className="text-xs"
                  >
                    Sửa thông tin sinh
                  </Button>
                  <Button
                    size="sm"
                    variant={savedNotice ? 'secondary' : 'outline'}
                    onClick={handleSaveCurrent}
                    className="text-xs"
                  >
                    <Save className="mr-1.5 size-3.5" />
                    {savedNotice ? 'Đã lưu hồ sơ' : 'Lưu hồ sơ'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExportReportJson}
                    className="text-xs"
                  >
                    <Download className="mr-1.5 size-3.5" />
                    JSON
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExportReportMarkdown}
                    className="text-xs"
                  >
                    <FileText className="mr-1.5 size-3.5" />
                    Markdown
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void exportZiWeiChartPng(activeChart)}
                    className="text-xs"
                  >
                    <ImageIcon className="mr-1.5 size-3.5" />
                    PNG
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.print()}
                    className="text-xs"
                  >
                    <Printer className="mr-1.5 size-3.5" />
                    In / PDF
                  </Button>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card-soft px-2 py-1 text-xs">
                    <span className="text-muted-foreground">Năm:</span>
                    <button
                      type="button"
                      onClick={() => updateTargetYear(-1)}
                      aria-label="Năm trước"
                      className="rounded px-1.5 font-bold hover:bg-card"
                    >
                      −
                    </button>
                    <strong className="px-1">{activeChart.annualLayer.targetYear}</strong>
                    <button
                      type="button"
                      onClick={() => updateTargetYear(1)}
                      aria-label="Năm sau"
                      className="rounded px-1.5 font-bold hover:bg-card"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Display toggles */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      { key: 'showLinks', label: 'Đường liên kết', icon: GitBranch },
                      { key: 'showMinorStars', label: 'Phụ tinh', icon: Eye },
                      { key: 'showSixHarmony', label: 'Nhị hợp', icon: GitBranch },
                      { key: 'showAnnualLayer', label: 'Sao lưu', icon: Eye },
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
                          ? 'border-jade bg-jade-soft text-foreground'
                          : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Birth Time Candidates Switcher (if Period or Unknown mode was selected) */}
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
                              ? 'border-jade bg-primary text-primary-foreground'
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

              {/* 6-View Research Studio Mode Bar (V3) */}
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card-soft/60 p-1.5">
                {(
                  [
                    { id: 'studio', label: 'Lá Số 12 Cung', icon: LayoutGrid },
                    { id: 'report', label: 'Báo Cáo (12 Cung · 12 Chương)', icon: BookOpen },
                    { id: 'temporal', label: 'Vận Hạn · Khảo Giờ', icon: Calendar },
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
                      'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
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
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_0.95fr]">
                  <NatalChartGrid
                    chart={activeChart}
                    selectedPalaceKey={selectedPalaceKey}
                    onSelectPalace={setSelectedPalaceKey}
                    options={displayOptions}
                  />
                  <PalaceInspector
                    chart={activeChart}
                    selectedPalaceKey={selectedPalaceKey}
                    onSelectPalace={setSelectedPalaceKey}
                  />
                </div>
              )}

              {workspaceMode === 'report' && (
                <AdvancedReportView
                  chart={activeChart}
                  onJumpToPalace={(key) => {
                    setSelectedPalaceKey(key);
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'temporal' && (
                <TemporalAnalysisView
                  chart={activeChart}
                  onChangeTargetYear={setExactTargetYear}
                  onSwitchCandidateHour={(repHour) => {
                    if (!activeInput) return;
                    setActiveInput({ ...activeInput, hour: repHour, minute: 0 });
                    setWorkspaceMode('studio');
                  }}
                />
              )}

              {workspaceMode === 'bazi' && <BaZiSynthesisView chart={activeChart} />}

              {workspaceMode === 'hopban' && <HopBanView chartA={activeChart} />}

              {workspaceMode === 'trachnhat' && <TrachNhatView chart={activeChart} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ZiWeiWorkspacePage;

