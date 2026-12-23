import React, { useMemo } from 'react';
import { Compass, Scale } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { calculateBaZiChart, synthesizeZiWeiAndBaZi } from '@/lib/bazi';
import type { ZiWeiChart } from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildBaziSynthesisContext } from '@/lib/ai/ziweiContextBuilder';

interface BaZiSynthesisViewProps {
  chart: ZiWeiChart;
  profileId?: string;
}

export const BaZiSynthesisView: React.FC<BaZiSynthesisViewProps> = ({ chart, profileId }) => {
  const bazi = useMemo(
    () =>
      calculateBaZiChart({
        gender: chart.input.gender,
        calendarType: chart.input.calendarType,
        year: chart.input.year,
        month: chart.input.month,
        day: chart.input.day,
        isLeapMonth: chart.input.isLeapMonth,
        hour: chart.input.hour,
        minute: chart.input.minute,
        longitude: chart.input.longitude,
        timeZone: chart.input.timeZone,
        timeStandard: chart.input.timeStandard,
        targetYear: chart.annualLayer.targetYear,
      }),
    [chart],
  );

  const synthesis = useMemo(() => synthesizeZiWeiAndBaZi(chart, bazi), [chart, bazi]);

  const pillarList = [bazi.pillars.year, bazi.pillars.month, bazi.pillars.day, bazi.pillars.hour];

  return (
    <div className="space-y-6">
      {/* Four Pillars Interactive Board */}
      <div className="oriental-card-gold space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
          <div>
            <div className="text-xs font-bold tracking-[0.16em] text-gold-soft uppercase">
              Bát Tự – Tứ Trụ (Lịch Tiết Khí Thiên Văn · Độc Lập Với Lịch Âm Tử Vi)
            </div>
            <h3 className="mt-1 mb-0 font-heading text-xl font-bold text-foreground">
              Nhật Chủ {bazi.dayMaster.stem} ({bazi.dayMaster.polarity} {bazi.dayMaster.element}) ·{' '}
              {bazi.strengthAssessment.verdict}
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Badge variant="outline">Tiết khí: {bazi.currentSolarTerm}</Badge>
            <Badge variant="outline">Kinh độ Mặt Trời: {bazi.solarLongitudeDeg}°</Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {pillarList.map((p) => {
            const isDay = p.position === 'day';
            return (
              <div
                key={p.position}
                className={cn(
                  'rounded-xl border p-4 text-center',
                  isDay ? 'border-2 border-primary bg-primary/10' : 'border-border bg-card',
                )}
              >
                <div className="text-[0.7rem] font-bold text-muted-foreground uppercase">{p.labelVi}</div>
                <Badge variant={isDay ? 'default' : 'secondary'} className="mt-1 text-[0.68rem]">
                  {p.stemTenGod}
                </Badge>
                <div className="mt-2 font-cjk text-2xl font-bold text-foreground">
                  {p.pillar.labelZh}
                </div>
                <div className="font-heading text-base font-bold text-foreground">{p.pillar.label}</div>
                <div className="text-[0.7rem] text-muted-foreground">
                  {p.pillar.stemElement} / {p.pillar.branchElement} · {p.pillar.napAm.name}
                </div>
                <div className="mt-2.5 border-t border-border/70 pt-2 text-left text-[0.7rem]">
                  <div className="font-semibold text-muted-foreground">Tàng Can:</div>
                  {p.hiddenStems.map((h) => (
                    <div key={`${h.stem}-${h.role}`} className="flex justify-between">
                      <span>
                        <strong>{h.stem}</strong> ({h.role})
                      </span>
                      <span className="text-primary">{h.tenGod}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Strength Assessment + Interactions + Luck Cycles */}
        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          <div className="space-y-1.5 rounded-xl border border-border bg-card p-4">
            <div className="font-bold text-primary uppercase">
              Vượng Suy & Điều Hậu (Nhận Định Phương Pháp Luận)
            </div>
            <p className="m-0 text-foreground">{bazi.strengthAssessment.rationale}</p>
            <p className="m-0 text-muted-foreground">{bazi.strengthAssessment.climateNote}</p>
            <div className="pt-1">
              Hành điều hòa tham khảo:{' '}
              <strong>{bazi.strengthAssessment.favorableElementsHint.join(', ')}</strong> · Hành cần tiết chế:{' '}
              <strong>{bazi.strengthAssessment.cautionElementsHint.join(', ')}</strong>
            </div>
            <p className="m-0 italic text-[0.7rem] text-muted-foreground">
              {bazi.strengthAssessment.methodNote}
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            <div className="font-bold text-gold-soft uppercase">Quan Hệ Địa Chi & Khởi Vận</div>
            <div className="text-foreground">
              <strong>Hợp:</strong> {bazi.branchInteractions.harmonies.join(', ') || 'Không có lục hợp trực diện'}
            </div>
            <div className="text-foreground">
              <strong>Xung / Hình / Hại:</strong>{' '}
              {[
                ...bazi.branchInteractions.clashes,
                ...bazi.branchInteractions.punishments,
                ...bazi.branchInteractions.harms,
              ].join(', ') || 'Không có xung hình trực diện'}
            </div>
            <div className="text-muted-foreground">{bazi.luckStartDetail}</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {bazi.luckCycles.map((lc) => {
                const isActive = bazi.annualPillar.activeLuckCycle?.index === lc.index;
                return (
                  <div
                    key={lc.index}
                    className={cn(
                      'rounded-lg border px-2 py-1 text-[0.68rem]',
                      isActive ? 'border-primary bg-primary/10 font-bold text-foreground' : 'border-border bg-card-soft/50',
                    )}
                  >
                    {lc.pillar.label} ({lc.startAge}–{lc.endAge}t)
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Cross-Method Synthesis: Tử Vi × Bát Tự */}
      <div className="space-y-4">
        <div className="oriental-card flex items-start gap-3 p-4 text-xs">
          <Scale className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h3 className="m-0 font-heading text-lg font-bold text-foreground">
              Hội Luận Song Song: Tử Vi Đẩu Số × Bát Tự Tứ Trụ
            </h3>
            <p className="mt-1 mb-0 text-muted-foreground">{synthesis.methodologyDisclaimer}</p>
          </div>
        </div>

        <div className="space-y-3">
          {synthesis.axes.map((ax) => (
            <div key={ax.topicId} className="oriental-card space-y-3 p-5 text-xs leading-relaxed">
              <div className="inline-flex items-center gap-1.5 font-heading text-base font-bold text-foreground">
                <Compass className="size-4 text-gold-soft" aria-hidden="true" />
                {ax.topicTitle}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card-soft/40 p-3.5">
                  <div className="font-bold text-primary">Nhận định Tử Vi</div>
                  <p className="mt-1 mb-1 text-foreground">{ax.ziweiFinding}</p>
                  <div className="text-[0.7rem] text-muted-foreground">Căn cứ: {ax.ziweiEvidence}</div>
                </div>
                <div className="rounded-xl border border-border bg-card-soft/40 p-3.5">
                  <div className="font-bold text-gold-soft">Nhận định Bát Tự</div>
                  <p className="mt-1 mb-1 text-foreground">{ax.baziFinding}</p>
                  <div className="text-[0.7rem] text-muted-foreground">Căn cứ: {ax.baziEvidence}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div><strong>Điểm tương đồng:</strong> {ax.similarities}</div>
                <div><strong>Điểm khác biệt:</strong> {ax.differences}</div>
              </div>
              <div className="rounded-lg border border-gold/40 bg-accent/45 p-3 text-foreground">
                <strong>Tổng hợp:</strong> {ax.synthesis}{' '}
                <span className="text-muted-foreground">({ax.conditions})</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live AI Bát Tự & Hội Luận Tử Vi × Bát Tự */}
      <ModuleAiAdvisor
        mode="bazi_synthesis"
        scopeId={chart.chartId}
        subKey={`bazi_synthesis_${chart.annualLayer.targetYear}`}
        title="Luận Giải Bát Tự & Hội Luận Tử Vi × Bát Tự"
        subtitle="Giải nghĩa Nhật Chủ, Nguyệt Lệnh, Thập Thần, hành cân bằng Ngũ Hành và đối chiếu điểm giao thoa giữa Tử Vi với Bát Tự theo ngôn ngữ đời thường."
        buttonLabel="Xem Luận Giải Bát Tự & Hội Luận"
        profileId={profileId}
        chartId={chart.chartId}
        targetYear={chart.annualLayer.targetYear}
        buildContext={() => buildBaziSynthesisContext(chart, bazi, synthesis)}
        userRequest="Hãy giải thích ngọn ngành Tứ Trụ Bát Tự (Nhật Chủ, Vượng/Nhược, Thập Thần, hành điều hậu) và hội luận đối chiếu sâu sắc với lá số Tử Vi bằng tiếng Việt dễ hiểu, có ví dụ đời thực và lời khuyên cân bằng Ngũ Hành."
      />
    </div>
  );
};

