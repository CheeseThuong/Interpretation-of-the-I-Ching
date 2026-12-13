import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Compass, History, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  buildHistoricalReview,
  compareBirthTimeCandidates,
  computeTemporalSnapshot,
  loadHistoricalFeedback,
  saveHistoricalFeedback,
  type HistoricalFeedbackRating,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildTemporalContext } from '@/lib/ai/ziweiContextBuilder';

interface TemporalAnalysisViewProps {
  chart: ZiWeiChart;
  profileId?: string;
  onChangeTargetYear: (year: number) => void;
  onSwitchCandidateHour: (repHour: number) => void;
}

const FEEDBACK_OPTIONS: ReadonlyArray<{ id: HistoricalFeedbackRating; label: string }> = [
  { id: 'similar', label: 'Có nét tương đồng' },
  { id: 'partial', label: 'Tương đồng một phần' },
  { id: 'not_similar', label: 'Không tương đồng' },
  { id: 'forgot', label: 'Không nhớ' },
  { id: 'prefer_not_to_answer', label: 'Không muốn trả lời' },
];

export const TemporalAnalysisView: React.FC<TemporalAnalysisViewProps> = ({
  chart,
  profileId,
  onChangeTargetYear,
  onSwitchCandidateHour,
}) => {
  const [subTab, setSubTab] = useState<'timeline' | 'historical' | 'explorer'>('timeline');
  const [feedbackMap, setFeedbackMap] = useState(() => loadHistoricalFeedback(chart.chartId));
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});

  const snapshot = useMemo(
    () => computeTemporalSnapshot(chart, chart.annualLayer.targetYear),
    [chart],
  );
  const historicalYears = useMemo(
    () => buildHistoricalReview(chart, chart.annualLayer.targetYear, 3),
    [chart],
  );
  const birthTimeComparison = useMemo(
    () => compareBirthTimeCandidates(chart.input),
    [chart.input],
  );

  const handleSaveFeedback = (year: number, rating: HistoricalFeedbackRating) => {
    const record = {
      chartId: chart.chartId,
      year,
      rating,
      userEventNote: draftNotes[year] ?? feedbackMap[year]?.userEventNote ?? '',
      recordedAt: new Date().toISOString(),
    };
    saveHistoricalFeedback(record);
    setFeedbackMap((prev) => ({ ...prev, [year]: record }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card-soft/60 p-1.5">
        {(
          [
            { id: 'timeline', label: 'Đại Hạn · Lưu Niên · Lưu Nguyệt (12 tháng)', icon: Calendar },
            { id: 'historical', label: 'Đối Chiếu Quá Khứ (3 năm gần nhất)', icon: History },
            { id: 'explorer', label: 'Khảo Giờ Sinh (So sánh 12 canh giờ)', icon: Compass },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
              subTab === t.id ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <t.icon className="size-3.5 text-primary" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ĐẠI HẠN + LƯU NIÊN / TIỂU HẠN + LƯU NGUYỆT 12 THÁNG */}
      {subTab === 'timeline' && (
        <div className="space-y-5">
          {/* Đại Hạn Timeline */}
          <div className="oriental-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                  Chu Kỳ Đại Hạn (Mỗi giai đoạn 10 năm · {chart.isClockwiseMajorPeriod ? 'Thuận hành' : 'Nghịch hành'})
                </h3>
                <p className="m-0 text-xs text-muted-foreground">
                  Dữ liệu bản mệnh bất biến khi thay đổi năm luận giải. Bấm một giai đoạn để chuyển nhanh năm xem vận.
                </p>
              </div>
              <Badge variant="outline">{chart.cuc.name}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {chart.majorPeriods.slice(0, 12).map((mp) => {
                const isCurrent = snapshot.activeMajorPeriod?.index === mp.index;
                return (
                  <button
                    key={mp.index}
                    type="button"
                    onClick={() => onChangeTargetYear(mp.startYear)}
                    className={cn(
                      'rounded-xl border p-3 text-left text-xs transition-colors',
                      isCurrent
                        ? 'border-2 border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card-soft/40 hover:border-gold',
                    )}
                  >
                    <div className="font-bold text-foreground">
                      {mp.startAge}–{mp.endAge} tuổi
                    </div>
                    <div className="font-heading text-sm font-bold text-primary">{mp.palaceName}</div>
                    <div className="text-[0.7rem] text-muted-foreground">
                      {mp.stem} {mp.branch} · {mp.startYear}–{mp.endYear}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lưu Niên vs Tiểu Hạn (strictly separated) */}
          <div className="oriental-card-gold grid grid-cols-1 gap-4 p-5 text-xs md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-[0.7rem] font-bold text-primary uppercase">Đại Hạn Đang Xét</div>
              <div className="mt-1 font-heading text-base font-bold text-foreground">
                {snapshot.activeMajorPeriod?.palaceName ?? '—'} ({snapshot.activeMajorPeriod?.branch ?? '—'})
              </div>
              <div className="text-muted-foreground">
                {snapshot.activeMajorPeriod
                  ? `${snapshot.activeMajorPeriod.startAge}–${snapshot.activeMajorPeriod.endAge} tuổi âm (${snapshot.activeMajorPeriod.startYear}–${snapshot.activeMajorPeriod.endYear})`
                  : 'Ngoài khung Đại Hạn chuẩn'}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-[0.7rem] font-bold text-gold-soft uppercase">Lưu Niên / Lưu Thái Tuế</div>
              <div className="mt-1 font-heading text-base font-bold text-foreground">
                Năm {snapshot.year} ({snapshot.yearPillar.label})
              </div>
              <div className="text-muted-foreground">
                Lưu Thái Tuế tại cung <strong>{snapshot.luuThaiTuePalaceName}</strong> ({snapshot.luuThaiTueBranch}) ·{' '}
                {snapshot.lunarAge} tuổi âm ({snapshot.solarAge} tuổi dương)
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-[0.7rem] font-bold text-cinnabar-text uppercase">Tiểu Hạn (Tách Bạch Lưu Niên)</div>
              <div className="mt-1 font-heading text-base font-bold text-foreground">
                Cung {snapshot.tieuHanPalaceName} ({snapshot.tieuHanBranch})
              </div>
              <div className="text-muted-foreground">
                Lưu Tứ Hóa: {snapshot.luuTuHoa.map((x) => `${x.type.replace('Hóa ', '')}/${x.starName}`).join(', ')}
              </div>
            </div>
          </div>

          {/* Lưu Nguyệt 12 Tháng */}
          <div className="oriental-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                Lưu Nguyệt 12 Tháng Năm {snapshot.year} ({snapshot.yearPillar.label})
              </h3>
              {snapshot.leapLunarMonth && (
                <Badge variant="outline">
                  Năm {snapshot.year} có tháng {snapshot.leapLunarMonth} nhuận âm lịch
                </Badge>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {snapshot.months.map((m) => (
                <div key={m.lunarMonth} className="rounded-xl border border-border bg-card-soft/40 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
                    <span className="font-bold text-foreground">
                      Tháng {m.lunarMonth} ÂL ({m.monthPillar.label})
                    </span>
                    <Badge variant="outline" className="text-[0.65rem]">
                      Cung {m.palaceName}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[0.7rem] text-muted-foreground">Dương lịch: {m.solarSpanLabel}</div>
                  <p className="mt-1.5 mb-1.5 text-foreground">{m.highlightTheme}</p>
                  <div className="text-[0.68rem] text-muted-foreground">
                    Lưu Tứ Hóa tháng: {m.luuTuHoa.map((x) => `${x.type.replace('Hóa ', '')}/${x.starName}`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HISTORICAL REVIEW (3 YEARS BACK + SEPARATED USER FEEDBACK) */}
      {subTab === 'historical' && (
        <div className="space-y-4">
          <div className="oriental-card p-4 text-xs text-muted-foreground">
            Hiển thị mặc định <strong>3 năm hoàn chỉnh trước năm {chart.annualLayer.targetYear}</strong> để bạn tự đối chiếu. Phản hồi và sự kiện bạn ghi nhận được lưu riêng biệt, không dùng để chỉnh sửa ngầm nhận định của hệ thống.
          </div>
          {historicalYears.map((h) => {
            const saved = feedbackMap[h.year];
            return (
              <div key={h.year} className="oriental-card space-y-3 p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="m-0 font-heading text-base font-bold text-foreground">
                    Năm {h.year} ({h.yearPillar.label}) — {h.lunarAge} tuổi âm
                  </h4>
                  <Badge variant="outline">
                    ĐH: {h.activeMajorPeriod?.palaceName ?? '—'} · Lưu Thái Tuế: {h.luuThaiTuePalaceName} · Tiểu Hạn: {h.tieuHanPalaceName}
                  </Badge>
                </div>
                <p className="m-0 text-foreground">{h.focusSummary}</p>
                <div className="text-muted-foreground">
                  Lưu Tứ Hóa năm {h.year}: {h.luuTuHoa.map((x) => `${x.type} (${x.starName} · ${x.palaceName})`).join(' · ')}
                </div>

                {/* User Feedback Row */}
                <div className="space-y-2 border-t border-border pt-3">
                  <div className="font-semibold text-foreground">Ghi nhận đối chiếu của bạn (tách biệt với nhận định hệ thống):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {FEEDBACK_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSaveFeedback(h.year, opt.id)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1 text-[0.72rem] font-medium transition-colors',
                          saved?.rating === opt.id
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-border bg-card text-muted-foreground hover:border-gold',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Ghi chú sự kiện thực tế bạn nhớ trong năm này (lưu cục bộ trên trình duyệt)..."
                      value={draftNotes[h.year] ?? saved?.userEventNote ?? ''}
                      onChange={(e) => setDraftNotes((prev) => ({ ...prev, [h.year]: e.target.value }))}
                      className="h-9 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSaveFeedback(h.year, saved?.rating ?? 'partial')}
                      className="shrink-0 text-xs"
                    >
                      <Save className="mr-1 size-3.5" />
                      Lưu
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: BIRTH TIME EXPLORER (QUALITATIVE COMPARISON TABLE) */}
      {subTab === 'explorer' && (
        <div className="oriental-card space-y-4 p-5 text-xs">
          <div>
            <h3 className="m-0 font-heading text-lg font-bold text-foreground">
              Khảo Giờ Sinh — Đối Chiếu Định Tính 12 Canh Giờ Ứng Viên
            </h3>
            <p className="mt-1 mb-0 text-muted-foreground">
              So sánh cấu trúc Mệnh, Thân, Ngũ Hành Cục và các cung trọng yếu. Hệ thống không tự gán xác suất phần trăm hay tự động sửa giờ sinh gốc của bạn.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {birthTimeComparison.invariants.map((inv, i) => (
                <Badge key={i} variant="secondary" className="text-[0.68rem]">
                  {inv}
                </Badge>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-card-soft/60 text-[0.7rem] uppercase">
                  <th className="p-2.5">Canh giờ</th>
                  <th className="p-2.5">Mệnh / Thân</th>
                  <th className="p-2.5">Cục</th>
                  <th className="p-2.5">Chính tinh Mệnh</th>
                  <th className="p-2.5">Quan Lộc</th>
                  <th className="p-2.5">Tài Bạch</th>
                  <th className="p-2.5">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {birthTimeComparison.candidates.map((c) => {
                  const isCurrent = c.branchIdx === chart.pillars.hour.branchIdx;
                  return (
                    <tr
                      key={c.branchIdx}
                      className={cn(
                        'border-b border-border/60',
                        isCurrent && 'bg-primary/10 font-semibold',
                      )}
                    >
                      <td className="p-2.5">
                        <div className="inline-flex items-center gap-1">
                          <Clock className="size-3 text-primary" />
                          <span>Giờ {c.branchName}</span>
                        </div>
                        <div className="text-[0.68rem] text-muted-foreground">{c.rangeLabel}</div>
                      </td>
                      <td className="p-2.5">
                        Mệnh {c.menhBranch} · Thân cư {c.thanCuPalaceName}
                      </td>
                      <td className="p-2.5">{c.cucName}</td>
                      <td className="p-2.5">{c.menhMajors.join(', ')}</td>
                      <td className="p-2.5">{c.quanMajors.join(', ')}</td>
                      <td className="p-2.5">{c.taiMajors.join(', ')}</td>
                      <td className="p-2.5">
                        <Button
                          size="sm"
                          variant={isCurrent ? 'secondary' : 'outline'}
                          onClick={() => onSwitchCandidateHour(c.representativeHour)}
                          className="h-7 text-[0.7rem]"
                        >
                          {isCurrent ? 'Đang xem' : 'Mở lá số'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Interpretation for Temporal & Birth-Hour Rectification */}
      <ModuleAiAdvisor
        mode="temporal_rectification"
        scopeId={chart.chartId}
        subKey={`temporal_${subTab}_${chart.annualLayer.targetYear}`}
        title={`Luận Giải AI Vận Hạn Năm ${chart.annualLayer.targetYear} & Khảo Giờ Sinh`}
        subtitle="Phân tích ngọn ngành Đại Hạn 10 năm, Lưu Niên, Tiểu Hạn, nhịp 12 tháng Lưu Nguyệt và gợi ý đối chiếu mốc quá khứ bằng ngôn ngữ dễ hiểu."
        buttonLabel="Luận Vận Hạn & Khảo Giờ bằng AI"
        profileId={profileId}
        chartId={chart.chartId}
        targetYear={chart.annualLayer.targetYear}
        buildContext={() =>
          buildTemporalContext({
            chart,
            snapshot,
            historicalYears,
            rectificationCandidates: birthTimeComparison.candidates,
          })
        }
        userRequest={`Hãy luận giải chi tiết vận hạn năm ${chart.annualLayer.targetYear} (Đại Hạn 10 năm, Lưu Niên, Tiểu Hạn, Lưu Tứ Hóa, các tháng Lưu Nguyệt đáng chú ý) và đưa ra gợi ý thực tế để mệnh chủ chủ động nắm bắt cơ hội, giảm rủi ro.`}
      />
    </div>
  );
};

