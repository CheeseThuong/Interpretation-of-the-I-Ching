import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import { getCloudAiRequestHeaders } from '@/lib/ai/clientCloudSettings';
import {
  buildFullNatalReport,
  createInitialSectionPlan,
  persistSectionState,
  runConsistencyValidation,
  type OrchestratedSectionState,
  type PalaceKey,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';

interface AdvancedReportViewProps {
  chart: ZiWeiChart;
  baziNarrative?: string;
  onJumpToPalace: (key: PalaceKey) => void;
}

type ReportSectionTab = 'part1' | 'part2' | 'part3' | 'part4_axes' | 'part4_chapters' | 'part5_6' | 'orchestrator';

export const AdvancedReportView: React.FC<AdvancedReportViewProps> = ({
  chart,
  baziNarrative,
  onJumpToPalace,
}) => {
  const report = useMemo(
    () => buildFullNatalReport(chart, baziNarrative),
    [chart, baziNarrative],
  );
  const [activeTab, setActiveTab] = useState<ReportSectionTab>('part1');
  const [expandedPalaces, setExpandedPalaces] = useState<Record<string, boolean>>({ menh: true });
  const [tierVisibility, setTierVisibility] = useState<{
    tier2: boolean;
    tier3: boolean;
    tier4: boolean;
  }>({
    tier2: true,
    tier3: true,
    tier4: false,
  });

  // Section-based Qwen Report Orchestrator
  const [sections, setSections] = useState<OrchestratedSectionState[]>(() =>
    createInitialSectionPlan(chart),
  );
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const cancelBatchRef = useRef(false);

  const completedAiTexts = useMemo(
    () => sections.filter((s) => s.status === 'completed' && s.content).map((s) => s.content),
    [sections],
  );
  const audit = useMemo(
    () => runConsistencyValidation(chart, report, completedAiTexts),
    [chart, report, completedAiTexts],
  );

  const updateSection = (
    sectionId: string,
    patch: Partial<OrchestratedSectionState>,
  ) => {
    setSections((prev) => {
      const next = prev.map((s) => (s.sectionId === sectionId ? { ...s, ...patch } : s));
      persistSectionState(chart, next);
      return next;
    });
  };

  const generateOneSection = async (sec: OrchestratedSectionState): Promise<boolean> => {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    updateSection(sec.sectionId, { status: 'running', error: undefined, content: '' });

    try {
      const resp = await fetch('/api/ai/ziwei', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getCloudAiRequestHeaders() },
        signal: ctrl.signal,
        body: JSON.stringify({
          input: chart.input,
          mode: sec.mode,
          palaceKey: sec.palaceKey,
          question: sec.promptQuestion,
          enableThinking: false,
        }),
      });
      if (!resp.ok || !resp.body) {
        updateSection(sec.sectionId, {
          status: 'failed',
          error: `HTTP ${resp.status}`,
        });
        return false;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      let fullText = '';
      let model = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';
        for (const raw of parts) {
          const t = raw.trim();
          if (!t.startsWith('data: ')) continue;
          try {
            const ev = JSON.parse(t.slice(6)) as {
              type: string;
              delta?: string;
              model?: string;
              message?: string;
            };
            if (ev.type === 'meta' && ev.model) model = ev.model;
            if (ev.type === 'delta' && ev.delta) {
              fullText += ev.delta;
              updateSection(sec.sectionId, { content: fullText, model });
            }
            if (ev.type === 'error' && ev.message) {
              updateSection(sec.sectionId, { status: 'failed', error: ev.message });
              return false;
            }
          } catch {
            // ignore partial SSE chunk
          }
        }
      }

      if (fullText.trim()) {
        updateSection(sec.sectionId, {
          status: 'completed',
          content: fullText,
          model,
          updatedAt: new Date().toISOString(),
        });
        return true;
      }
      updateSection(sec.sectionId, { status: 'failed', error: 'Không nhận được nội dung từ Qwen.' });
      return false;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        updateSection(sec.sectionId, { status: 'cancelled' });
        return false;
      }
      updateSection(sec.sectionId, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'Lỗi kết nối',
      });
      return false;
    } finally {
      abortRef.current = null;
    }
  };

  const runBatch = async (onlyFailed = false) => {
    cancelBatchRef.current = false;
    setIsBatchRunning(true);
    const targets = sections.filter((s) =>
      onlyFailed ? s.status === 'failed' || s.status === 'cancelled' : s.status !== 'completed',
    );
    for (const sec of targets) {
      if (cancelBatchRef.current) break;
      await generateOneSection(sec);
    }
    setIsBatchRunning(false);
  };

  const cancelBatch = () => {
    cancelBatchRef.current = true;
    abortRef.current?.abort();
    setIsBatchRunning(false);
  };

  const completedCount = sections.filter((s) => s.status === 'completed').length;

  return (
    <div className="space-y-5">
      {/* Consistency Validation Audit Header */}
      <div
        className={cn(
          'oriental-card flex flex-wrap items-center justify-between gap-3 p-4',
          audit.passed ? 'border-jade/40' : 'border-cinnabar/50',
        )}
      >
        <div className="flex items-start gap-3">
          {audit.passed ? (
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-jade" />
          ) : (
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-cinnabar-text" />
          )}
          <div>
            <div className="text-sm font-bold text-foreground">
              Consistency Validation Engine:{' '}
              {audit.passed
                ? `Đạt ${audit.totalChecks}/${audit.totalChecks} tiêu chí (Cấu trúc · Luận điểm · Nhất quán)`
                : `Cảnh báo ${audit.failedChecks}/${audit.totalChecks} tiêu chí`}
            </div>
            <p className="m-0 text-xs text-muted-foreground">
              Chart ID: <code>{report.chartId}</code> · Năm luận giải: <strong>{report.targetYear}</strong> ·{' '}
              Trường phái: <strong>{chart.ruleProfile.name}</strong>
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
            { id: 'part1', label: 'I. Tổng Quan' },
            { id: 'part2', label: 'II. Bắt Mạch (10 chiều)' },
            { id: 'part3', label: 'III. Đầy Đủ 12 Cung (A–M) & Thân' },
            { id: 'part4_axes', label: 'IVa. 4+4 Trục Liên Cung' },
            { id: 'part4_chapters', label: 'IVb. 12 Chương (4 Tầng)' },
            { id: 'part5_6', label: 'V–VI. Cách Cục & Tổng Kết' },
            { id: 'orchestrator', label: `Qwen AI Sections (${completedCount}/${sections.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
              activeTab === tab.id
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* PART I: OVERVIEW */}
      {activeTab === 'part1' && (
        <div className="oriental-card space-y-4 p-6">
          <h3 className="m-0 font-heading text-xl font-bold text-foreground">
            PHẦN I — TỔNG QUAN LÁ SỐ
          </h3>
          <p className="m-0 text-sm font-medium text-foreground">{report.part1Overview.coreIdentity}</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card-soft/50 p-4 text-xs leading-relaxed">
              <div className="mb-1 font-bold text-jade uppercase">Mệnh – Cục & Mệnh – Thân</div>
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
            <div className="rounded-xl border border-jade/30 bg-jade-soft/30 p-4 text-xs">
              <div className="mb-1.5 font-bold text-jade">Điểm Tựa Nổi Bật</div>
              <ul className="m-0 list-disc space-y-1 pl-4 text-foreground">
                {report.part1Overview.anchors.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-cinnabar/30 bg-cinnabar-soft/30 p-4 text-xs">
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

      {/* PART II: HUMAN PROFILE (10 DIMENSIONS) */}
      {activeTab === 'part2' && (
        <div className="oriental-card space-y-4 p-6">
          <div>
            <h3 className="m-0 font-heading text-xl font-bold text-foreground">
              PHẦN II — BẮT MẠCH CON NGƯỜI (10 CHIỀU CẤU TRÚC)
            </h3>
            <p className="mt-1 mb-0 text-xs text-muted-foreground">
              Mọi nhận định đều truy vết từ vị trí cung & sao thực tế trên lá số, không dùng mô tả chung chung kiểu hiệu ứng Barnum.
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

      {/* PART III: FULL 12 PALACES (A-M) + CUNG THÂN */}
      {activeTab === 'part3' && (
        <div className="space-y-4">
          {/* Dedicated Cung Thân Card */}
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
            <p className="m-0 italic text-muted-foreground">{report.part3ThanPalace.temporalNote}</p>
          </div>

          {/* All 12 Palaces Accordion (A -> M) */}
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
                      <div>
                        <strong>D. Phân tích Tam hợp (từng cung riêng):</strong>
                        <ul className="mt-1 mb-0 list-disc space-y-1 pl-5 text-muted-foreground">
                          {p.sections.D_trineAnalysis.map((t) => (
                            <li key={t.palaceName}>{t.summary}</li>
                          ))}
                        </ul>
                      </div>
                      <div><strong>E. Phân tích Xung chiếu (đối cung):</strong> {p.sections.E_oppositeAnalysis}</div>
                      <div><strong>F. Quan hệ bổ sung (Nhị hợp · Giáp cung · Tứ Hóa):</strong> {p.sections.F_additionalRelations}</div>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="rounded-lg border border-jade/30 bg-jade-soft/25 p-3">
                          <strong className="text-jade">G. Điểm thuận lợi:</strong>
                          <ul className="mt-1 mb-0 list-disc pl-4">
                            {p.sections.G_favorablePoints.map((x, i) => <li key={i}>{x}</li>)}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-cinnabar/30 bg-cinnabar-soft/25 p-3">
                          <strong className="text-cinnabar-text">H. Điểm cần lưu tâm:</strong>
                          <ul className="mt-1 mb-0 list-disc pl-4">
                            {p.sections.H_cautionPoints.map((x, i) => <li key={i}>{x}</li>)}
                          </ul>
                        </div>
                      </div>
                      <div><strong>I. Tổng hợp logic:</strong> {p.sections.I_logicalSynthesis}</div>
                      <div><strong>J. Vận hạn liên quan:</strong> {p.sections.J_temporalContext}</div>
                      <div><strong>K. Diễn giải đời thực:</strong> {p.sections.K_realLifeInterpretation}</div>
                      <div>
                        <strong>L. Khuyến nghị thực tế:</strong>
                        <ul className="mt-1 mb-0 list-disc pl-5 text-muted-foreground">
                          {p.sections.L_practicalAdvice.map((x, i) => <li key={i}>{x}</li>)}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-border bg-card-soft/60 p-3 text-[0.72rem] text-muted-foreground">
                        <strong>M. Căn cứ & Truy vết:</strong> Rule IDs: <code>{p.sections.M_classicalEvidence.ruleIds.join(', ')}</code>
                        <div className="mt-1">{p.sections.M_classicalEvidence.limitations.join(' ')}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART IVa: 4 STRUCTURAL + 4 THEMATIC AXES */}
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

      {/* PART IVb: 12 CHAPTERS WITH 4-TIER TOGGLES (V3 SECTION 17) */}
      {activeTab === 'part4_chapters' && (
        <div className="space-y-4">
          <div className="oriental-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Layers className="size-4 text-jade" />
              Chế độ hiển thị 4 tầng (Tầng 1 Đời thực luôn mở):
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTierVisibility((v) => ({ ...v, tier2: !v.tier2 }))}
                className={cn(
                  'rounded-lg border px-3 py-1.5 font-semibold',
                  tierVisibility.tier2 ? 'border-jade bg-jade-soft text-foreground' : 'border-border text-muted-foreground',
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
              <button
                type="button"
                onClick={() => setTierVisibility((v) => ({ ...v, tier4: !v.tier4 }))}
                className={cn(
                  'rounded-lg border px-3 py-1.5 font-semibold',
                  tierVisibility.tier4 ? 'border-cinnabar/60 bg-cinnabar-soft text-foreground' : 'border-border text-muted-foreground',
                )}
              >
                Tầng 4 — Evidence & Counter-evidence
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {report.part4Chapters.map((ch) => (
              <article key={ch.chapterId} className="oriental-card space-y-3 p-5 text-xs leading-relaxed">
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">{ch.title}</h3>

                {/* Tier 1 — Đời thực */}
                <div className="space-y-1.5 rounded-xl border border-border bg-card-soft/40 p-4">
                  <div className="font-bold text-jade uppercase">Tầng 1 — Luận Giải Đời Thực</div>
                  <p className="m-0 text-foreground">{ch.tier1Practical.overview}</p>
                  <p className="m-0 text-muted-foreground">{ch.tier1Practical.realLifeMeaning}</p>
                  <div className="pt-1">
                    <strong>Gợi ý thực tế:</strong>
                    <ul className="mt-1 mb-0 list-disc pl-4 text-muted-foreground">
                      {ch.tier1Practical.actionSuggestions.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                </div>

                {/* Tier 2 — Chuyên môn */}
                {tierVisibility.tier2 && (
                  <div className="space-y-1.5 rounded-xl border border-border-gold bg-card p-4">
                    <div className="font-bold text-gold-soft uppercase">Tầng 2 — Luận Giải Chuyên Môn</div>
                    <div><strong>Sao & Tổ hợp:</strong> {ch.tier2Technical.starsAndCombinations}</div>
                    <div><strong>Cách cục & Tứ Hóa:</strong> {ch.tier2Technical.patternsAndTransformations}</div>
                    <div><strong>Vận hạn:</strong> {ch.tier2Technical.temporalFactors}</div>
                  </div>
                )}

                {/* Tier 3 — Liên cung */}
                {tierVisibility.tier3 && (
                  <div className="space-y-1.5 rounded-xl border border-jade/35 bg-jade-soft/20 p-4">
                    <div className="font-bold text-jade uppercase">Tầng 3 — Cơ Chế Liên Cung</div>
                    <div><strong>Cơ chế tổng hợp:</strong> {ch.tier3InterPalace.crossPalaceLogic}</div>
                    <div><strong>Tam hợp:</strong> {ch.tier3InterPalace.trineMechanism}</div>
                    <div><strong>Xung chiếu:</strong> {ch.tier3InterPalace.oppositeMechanism}</div>
                    <div className="text-muted-foreground"><strong>Quan hệ bổ sung:</strong> {ch.tier3InterPalace.supplementaryLinks}</div>
                  </div>
                )}

                {/* Tier 4 — Evidence & Counter-evidence */}
                {tierVisibility.tier4 && (
                  <div className="space-y-1 rounded-xl border border-border bg-card-soft/70 p-3.5 text-[0.72rem] text-muted-foreground">
                    <div className="font-bold text-foreground uppercase">Tầng 4 — Evidence & Counter-evidence</div>
                    <div>Rule IDs: <code>{ch.tier4Evidence.ruleIds.join(', ')}</code></div>
                    <div>Claim IDs: <code>{ch.tier4Evidence.claimIds.join(', ')}</code></div>
                    <div>Relationship IDs: <code>{ch.tier4Evidence.relationshipIds.slice(0, 6).join(', ')}</code></div>
                    <div>Fact IDs: <code>{ch.tier4Evidence.factIds.slice(0, 8).join(', ')}</code></div>
                    {ch.tier4Evidence.counterEvidence.length > 0 && (
                      <div className="text-cinnabar-text">
                        <strong>Counter-evidence / Giới hạn:</strong> {ch.tier4Evidence.counterEvidence.slice(0, 3).join(' · ')}
                      </div>
                    )}
                    <div>Nguồn: {ch.tier4Evidence.sourceCitations.join(' · ')}</div>
                    <div className="italic">{ch.tier4Evidence.limitations.join(' ')}</div>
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
              PHẦN V — CÁCH CỤC CHUYÊN SÂU (3 TẦNG ĐIỀU KIỆN)
            </h3>
            {chart.patterns.length === 0 ? (
              <p className="m-0 text-muted-foreground">Chưa có cách cục chuẩn nổi bật tại Tam phương Mệnh.</p>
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
              <strong>Điểm phụ thuộc điều kiện / đan xen:</strong>
              <ul className="mt-1 mb-0 list-disc pl-5 text-muted-foreground">
                {report.part6Summary.conditionalFindings.slice(0, 6).map((x, i) => <li key={i}>{x}</li>)}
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

      {/* SECTION-BASED QWEN ORCHESTRATOR */}
      {activeTab === 'orchestrator' && (
        <div className="space-y-4">
          <div className="oriental-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="text-sm font-bold text-foreground">
                Qwen Report Orchestrator — Sinh & Lưu Riêng Từng Section ({completedCount}/{sections.length})
              </div>
              <p className="m-0 text-xs text-muted-foreground">
                Mỗi mục được gửi bằng subgraph thu gọn tới Qwen thật qua <code>/api/ai/ziwei</code> và lưu cache độc lập; lỗi một mục không làm mất các mục khác.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!isBatchRunning ? (
                <>
                  <Button size="sm" onClick={() => void runBatch(false)} className="text-xs">
                    <Play className="mr-1.5 size-3.5" />
                    {completedCount > 0 ? 'Tiếp tục các mục chưa sinh' : 'Sinh lần lượt toàn bộ'}
                  </Button>
                  {sections.some((s) => s.status === 'failed' || s.status === 'cancelled') && (
                    <Button size="sm" variant="outline" onClick={() => void runBatch(true)} className="text-xs">
                      <RotateCcw className="mr-1.5 size-3.5" />
                      Thử lại mục lỗi
                    </Button>
                  )}
                </>
              ) : (
                <Button size="sm" variant="destructive" onClick={cancelBatch} className="text-xs">
                  <Square className="mr-1.5 size-3.5" />
                  Dừng tiến trình
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {sections.map((sec) => (
              <div key={sec.sectionId} className="oriental-card space-y-2.5 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {sec.status === 'completed' ? (
                      <CheckCircle2 className="size-4 text-jade" />
                    ) : sec.status === 'running' ? (
                      <Loader2 className="size-4 animate-spin text-jade" />
                    ) : (
                      <Sparkles className="size-4 text-gold-soft" />
                    )}
                    <strong className="text-sm text-foreground">{sec.label}</strong>
                    <Badge variant="outline">{sec.status}</Badge>
                    {sec.model && <Badge variant="secondary">{sec.model}</Badge>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isBatchRunning || sec.status === 'running'}
                    onClick={() => void generateOneSection(sec)}
                    className="text-xs"
                  >
                    {sec.status === 'completed' ? 'Sinh lại mục này' : 'Sinh bằng Qwen'}
                  </Button>
                </div>
                {sec.error && <div className="text-destructive">{sec.error}</div>}
                {sec.content && (
                  <div className="rounded-xl border border-border bg-card-soft/40 p-3.5">
                    <MarkdownRenderer content={sec.content} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

