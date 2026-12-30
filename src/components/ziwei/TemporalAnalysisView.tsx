import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Clock,
  Coins,
  Compass,
  Heart,
  History,
  Home,
  Save,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  buildHistoricalReview,
  compareBirthTimeCandidates,
  computeTemporalSnapshot,
  computeZiWeiDeepAnalytics,
  getLifespanYearBounds,
  getVietnamCurrentYearMonth,
  loadHistoricalFeedback,
  saveHistoricalFeedback,
  type AnnualDomainKey,
  type HistoricalFeedbackRating,
  type ZiWeiChart,
} from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildAnnualPillarContext, buildTemporalContext } from '@/lib/ai/ziweiContextBuilder';

const MultiYearTimeline = lazy(() => import('./MultiYearTimeline'));

interface TemporalAnalysisViewProps {
  chart: ZiWeiChart;
  profileId?: string;
  onChangeTargetYear: (year: number) => void;
  onChangeTargetLunarMonth?: (month: number) => void;
  onSwitchCandidateHour: (repHour: number) => void;
}

const FEEDBACK_OPTIONS: ReadonlyArray<{ id: HistoricalFeedbackRating; label: string }> = [
  { id: 'similar', label: 'Có nét tương đồng' },
  { id: 'partial', label: 'Tương đồng một phần' },
  { id: 'not_similar', label: 'Không tương đồng' },
  { id: 'forgot', label: 'Không nhớ' },
  { id: 'prefer_not_to_answer', label: 'Không muốn trả lời' },
];

const ANNUAL_PILLAR_META: ReadonlyArray<{
  key: AnnualDomainKey;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'career', shortLabel: 'Sự nghiệp & Công việc', icon: Briefcase },
  { key: 'finance', shortLabel: 'Tài chính', icon: Coins },
  { key: 'love', shortLabel: 'Tình cảm & Hôn nhân', icon: Heart },
  { key: 'family', shortLabel: 'Gia đạo & Điền trạch', icon: Home },
];

export const TemporalAnalysisView: React.FC<TemporalAnalysisViewProps> = ({
  chart,
  profileId,
  onChangeTargetYear,
  onChangeTargetLunarMonth,
  onSwitchCandidateHour,
}) => {
  const [subTab, setSubTab] = useState<'timeline' | 'historical' | 'explorer'>('timeline');
  const [activePillar, setActivePillar] = useState<AnnualDomainKey>('career');
  const [feedbackMap, setFeedbackMap] = useState(() => loadHistoricalFeedback(chart.chartId));
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});

  const snapshot = useMemo(
    () =>
      computeTemporalSnapshot(
        chart,
        chart.annualLayer.targetYear,
        chart.annualLayer.targetLunarMonth,
      ),
    [chart],
  );
  const deepAnalytics = useMemo(
    () => chart.deepAnalytics ?? computeZiWeiDeepAnalytics(chart),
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

  const currentVietnamYear = useMemo(() => getVietnamCurrentYearMonth().viewYear, []);
  const { minYear, maxYear } = useMemo(() => getLifespanYearBounds(chart), [chart]);
  const quickYears = useMemo(() => {
    const out: number[] = [];
    for (let offset = -1; offset <= 3; offset++) {
      const yr = currentVietnamYear + offset;
      if (yr >= minYear && yr <= maxYear) out.push(yr);
    }
    return out;
  }, [currentVietnamYear, minYear, maxYear]);

  const activePack = deepAnalytics.annualDomainPacks[activePillar];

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
      {/* Year Selector Bar */}
      <div className="oriental-card-gold flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <div className="space-y-0.5">
          <div className="font-heading text-sm font-bold text-foreground">
            Năm Xem Vận Hạn: {snapshot.year} ({snapshot.yearPillar.label}) · {snapshot.lunarAge} tuổi âm
          </div>
          <div className="text-[11px] text-muted-foreground">
            Đại Hạn: <strong className="text-foreground">{snapshot.activeMajorPeriod?.palaceName ?? '—'}</strong> · Lưu Thái Tuế:{' '}
            <strong className="text-foreground">{snapshot.luuThaiTuePalaceName}</strong> · Tiểu Hạn:{' '}
            <strong className="text-foreground">{snapshot.tieuHanPalaceName}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">Chọn nhanh năm:</span>
          {quickYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => onChangeTargetYear(yr)}
              className={cn(
                'min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                snapshot.year === yr
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-card text-foreground hover:border-gold',
              )}
            >
              {yr}
            </button>
          ))}
          <div className="inline-flex min-h-[34px] items-center gap-0.5 rounded-lg border border-border bg-card px-1">
            <button
              type="button"
              onClick={() => onChangeTargetYear(Math.max(minYear, snapshot.year - 1))}
              aria-label="Lùi một năm vận hạn"
              className="min-h-[30px] min-w-[28px] rounded px-1.5 font-bold hover:bg-card-soft"
            >
              −
            </button>
            <strong className="px-1.5 text-foreground">{snapshot.year}</strong>
            <button
              type="button"
              onClick={() => onChangeTargetYear(Math.min(maxYear, snapshot.year + 1))}
              aria-label="Tăng một năm vận hạn"
              className="min-h-[30px] min-w-[28px] rounded px-1.5 font-bold hover:bg-card-soft"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Year Interactive Timeline (Lazy-loaded SVG chart) */}
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <MultiYearTimeline
          chart={chart}
          selectedYear={snapshot.year}
          selectedLunarMonth={snapshot.viewLunarMonth}
          onSelectYear={onChangeTargetYear}
          onSelectLunarMonth={onChangeTargetLunarMonth}
        />
      </Suspense>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card-soft/60 p-1.5">
        {(
          [
            { id: 'timeline', label: 'Vận Năm 4 Trụ Cột · Đại Hạn · Lưu Nguyệt', icon: Calendar },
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

      {/* TAB 1: 4 TRỤ CỘT VẬN HẠN NĂM + ĐẠI HẠN + LƯU NIÊN / TIỂU HẠN + LƯU NGUYỆT 12 THÁNG */}
      {subTab === 'timeline' && (
        <div className="space-y-5">
          {/* 4 Annual Pillars Hub */}
          <div className="oriental-card space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                  Luận Giải Vận Hạn Năm {snapshot.year} ({snapshot.yearPillar.label}) — 4 Trụ Cột Đời Sống
                </h3>
                <p className="mt-0.5 mb-0 text-xs text-muted-foreground">
                  Chọn từng trụ cột để xem bài luận chuyên sâu riêng biệt (căn cứ đa tầng, sự kiện cụ thể &amp; chế hóa ứng tượng), tải mượt trên cả điện thoại.
                </p>
              </div>
              <Badge variant="outline">
                {deepAnalytics.doubleStarResonances.length} cặp Song Tinh năm {snapshot.year}
              </Badge>
            </div>

            {/* Song Tinh Lưu Niên strip */}
            {deepAnalytics.doubleStarResonances.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-border-gold/70 bg-card-soft/55 p-3 text-xs">
                <div className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Sparkles className="size-3.5 text-gold" aria-hidden="true" />
                  Hệ Thống Song Tinh Trùng Phùng Năm {snapshot.year}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {deepAnalytics.doubleStarResonances.slice(0, 12).map((ds) => (
                    <span
                      key={ds.id}
                      title={`${ds.natalStar} + ${ds.annualStar} (${ds.matchTypeLabel}) tại cung ${ds.activatedPalaceName}: ${ds.practicalMeaning}`}
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                        ds.polarity === 'cat'
                          ? 'border-gold bg-accent text-gold-soft'
                          : ds.polarity === 'hung'
                            ? 'border-cinnabar/40 bg-cinnabar-soft text-cinnabar-text'
                            : 'border-border bg-card text-foreground',
                      )}
                    >
                      {ds.pairName} · {ds.activatedPalaceName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 4 Pillar Selector Tabs */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {ANNUAL_PILLAR_META.map((pillar) => {
                const pack = deepAnalytics.annualDomainPacks[pillar.key];
                const isSelected = activePillar === pillar.key;
                const Icon = pillar.icon;
                return (
                  <button
                    key={pillar.key}
                    type="button"
                    onClick={() => setActivePillar(pillar.key)}
                    className={cn(
                      'flex flex-col justify-between rounded-xl border p-3 text-left transition-all',
                      isSelected
                        ? 'border-2 border-primary bg-primary/10 shadow-xs'
                        : 'border-border bg-card-soft/40 hover:border-gold hover:bg-card',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-foreground">
                        <Icon className="size-4 shrink-0 text-primary" />
                        {pillar.shortLabel}
                      </span>
                      {pack.relevantDoubleStars.length > 0 && (
                        <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-gold-soft">
                          {pack.relevantDoubleStars.length} Song Tinh
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 mb-0 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {pack.headlineTag}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Pillar Quick Evidence Card */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card-soft/45 p-3.5 text-xs md:grid-cols-2">
              <div className="space-y-1.5">
                <div className="font-semibold text-gold-soft">Điểm sáng &amp; Cơ hội ({activePack.domainTitle}):</div>
                {activePack.opportunityFlags.length > 0 ? (
                  <ul className="m-0 list-disc space-y-0.5 pl-4 text-muted-foreground">
                    {activePack.opportunityFlags.slice(0, 4).map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-muted-foreground">
                    Nền tảng vận hành ổn định, thuận lợi củng cố nội lực qua các cung {activePack.palaceSnapshots.slice(0, 3).map((s) => s.palaceName).join(' – ')}.
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-cinnabar-text">Thử thách &amp; Kiêng kỵ cần lưu tâm:</div>
                {activePack.riskFlags.length > 0 ? (
                  <ul className="m-0 list-disc space-y-0.5 pl-4 text-muted-foreground">
                    {activePack.riskFlags.slice(0, 4).map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-muted-foreground">
                    Áp lực biến động ở mức kiểm soát được; giữ kỷ luật kế hoạch và minh bạch giao tiếp.
                  </p>
                )}
              </div>
            </div>

            {/* Dedicated On-Demand Reader for the Selected Pillar */}
            <ModuleAiAdvisor
              mode="annual_pillar"
              scopeId={chart.chartId}
              subKey={`annual_pillar_${activePillar}_${snapshot.year}`}
              title={`${activePack.domainTitle} năm ${snapshot.year} (${activePack.headlineTag})`}
              subtitle={`Căn cứ đa tầng trên trục ${activePack.palaceSnapshots.slice(0, 4).map((s) => s.palaceName).join(' – ')}, kết hợp Đại Hạn, Tiểu Hạn, Song Tinh & Phi Tinh Tứ Hóa.`}
              buttonLabel={`Luận chuyên sâu ${activePack.domainTitle}`}
              emptyHint={
                activePillar === 'love'
                  ? `Nhấn nút để xem bài luận chuyên sâu Tình cảm & Hôn nhân năm ${snapshot.year} (đầy đủ 4 cấu phần, tách rõ hai nhánh Độc thân và Đã có người yêu / Đã lập gia đình, kèm phương pháp chế hóa ứng tượng).`
                  : `Nhấn nút để xem bài luận chuyên sâu trụ cột ${activePack.domainTitle} năm ${snapshot.year} (căn cứ đa tầng → sự kiện cụ thể → điểm sáng quý nhân → lời khuyên chế hóa & kiêng kỵ).`
              }
              profileId={profileId}
              chartId={chart.chartId}
              chart={chart}
              annualDomainKey={activePillar}
              targetYear={snapshot.year}
              buildContext={() => buildAnnualPillarContext(chart, activePillar)}
              userRequest={
                activePillar === 'love'
                  ? `Hãy luận giải chuyên sâu trụ cột Tình cảm và Hôn nhân năm ${snapshot.year} (${snapshot.yearPillar.label}) đầy đủ 4 cấu phần (350–500 từ), bắt buộc tách rõ hai nhánh: Nếu đương số đang độc thân và Nếu đương số đã có người yêu hoặc đã lập gia đình.`
                  : `Hãy luận giải chuyên sâu trụ cột ${activePack.domainTitle} năm ${snapshot.year} (${snapshot.yearPillar.label}) đầy đủ 4 cấu phần (350–500 từ): tiêu đề kèm nhãn tóm tắt trong ngoặc đơn, căn cứ đa tầng (sao gốc, Phi Hóa, Sao Lưu, Song Tinh), sự kiện cụ thể và lời khuyên chế hóa / kiêng kỵ.`
              }
            />
          </div>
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

      {/* Full Temporal & 4-Pillar Comprehensive Synthesis */}
      <ModuleAiAdvisor
        mode="temporal_rectification"
        scopeId={chart.chartId}
        subKey={`temporal_${subTab}_${chart.annualLayer.targetYear}`}
        title={`Tổng Hợp Toàn Cục Vận Hạn Năm ${chart.annualLayer.targetYear} & Khảo Giờ Sinh`}
        subtitle="Tổng luận đầy đủ cả 4 trụ cột đời sống trong năm, phối chiếu Đại Hạn 10 năm, Lưu Niên, Tiểu Hạn, nhịp 12 tháng Lưu Nguyệt và gợi ý đối chiếu mốc quá khứ."
        buttonLabel={`Luận Tổng Cục Vận Hạn Năm ${chart.annualLayer.targetYear}`}
        profileId={profileId}
        chartId={chart.chartId}
        chart={chart}
        targetYear={chart.annualLayer.targetYear}
        buildContext={() =>
          buildTemporalContext({
            chart,
            snapshot,
            historicalYears,
            rectificationCandidates: birthTimeComparison.candidates,
          })
        }
        userRequest={`Hãy luận giải chi tiết vận hạn năm ${chart.annualLayer.targetYear} trên cả 4 trụ cột (Sự nghiệp, Tài chính, Tình cảm & Hôn nhân tách hai nhánh, Gia đạo & Điền trạch), phối chiếu Đại Hạn 10 năm, Lưu Niên, Tiểu Hạn, hệ thống Song Tinh và lời khuyên chế hóa ứng tượng.`}
      />
    </div>
  );
};

