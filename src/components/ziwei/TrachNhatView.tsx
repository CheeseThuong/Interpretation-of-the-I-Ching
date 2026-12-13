import React, { useMemo, useState } from 'react';
import { CalendarCheck, Clock, Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  ELECTIONAL_PURPOSES,
  evaluateTrachNhatDay,
  type ElectionalPurpose,
} from '@/lib/electional/trachNhatEngine';
import type { ZiWeiChart } from '@/lib/ziwei';
import { cn } from '@/lib/utils';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildTrachNhatContext } from '@/lib/ai/ziweiContextBuilder';

interface TrachNhatViewProps {
  chart: ZiWeiChart;
  profileId?: string;
}

export const TrachNhatView: React.FC<TrachNhatViewProps> = ({ chart, profileId }) => {
  const now = new Date();
  const [day, setDay] = useState(now.getDate());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [purpose, setPurpose] = useState<ElectionalPurpose>('khai_truong');

  const result = useMemo(() => {
    try {
      return {
        data: evaluateTrachNhatDay({
          year,
          month,
          day,
          purpose,
          ownerYearBranchIdx: chart.pillars.year.branchIdx,
        }),
        error: null,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Ngày không hợp lệ.' };
    }
  }, [day, month, year, purpose, chart.pillars.year.branchIdx]);

  return (
    <div className="space-y-5">
      <div className="oriental-card-gold space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <CalendarCheck className="size-4" />
              Trạch Nhật — Xem Ngày Truyền Thống Minh Bạch Quy Tắc
            </div>
            <p className="mt-1 mb-0 text-xs text-muted-foreground">
              Đối chiếu Can Chi, Tiết khí, Thập Nhị Kiến Trừ, Giờ Hoàng Đạo và tuổi mệnh chủ ({chart.pillars.year.label}) — không chấm điểm tốt/xấu tùy tiện.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Ngày DL</label>
            <Input type="number" min={1} max={31} value={day} onChange={(e) => setDay(Number(e.target.value) || 1)} className="h-9 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Tháng DL</label>
            <Input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value) || 1)} className="h-9 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Năm DL</label>
            <Input type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value) || 2026)} className="h-9 text-xs" />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-muted-foreground">Loại sự việc</label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as ElectionalPurpose)}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs"
            >
              {(Object.keys(ELECTIONAL_PURPOSES) as ElectionalPurpose[]).map((k) => (
                <option key={k} value={k}>
                  {ELECTIONAL_PURPOSES[k].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {result.error && (
        <div className="oriental-card border-destructive/40 p-4 text-xs text-destructive">
          {result.error}
        </div>
      )}

      {result.data && (
        <div className="oriental-card space-y-4 p-5 text-xs leading-relaxed">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="m-0 font-heading text-xl font-bold text-foreground">
                Ngày {result.data.dayPillar.label} ({result.data.solarDate.day}/{result.data.solarDate.month}/{result.data.solarDate.year} DL ·{' '}
                {result.data.lunarDate.day}/{result.data.lunarDate.month}
                {result.data.lunarDate.isLeap ? ' nhuận' : ''}/{result.data.lunarDate.year} ÂL)
              </h3>
              <p className="mt-1 mb-0 text-muted-foreground">
                Tiết khí: <strong>{result.data.solarTerm}</strong> · Tháng tiết khí:{' '}
                <strong>{result.data.monthPillar.label}</strong> · Trực:{' '}
                <strong className="text-primary">{result.data.officer.name}</strong> ({result.data.officer.meaning})
              </p>
            </div>
            <Badge
              variant={
                result.data.qualitativeFit === 'Thuận theo quy ước truyền thống'
                  ? 'default'
                  : result.data.qualitativeFit === 'Nên cân nhắc tránh theo truyền thống'
                    ? 'destructive'
                    : 'outline'
              }
            >
              {result.data.qualitativeFit}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card-soft/40 p-3.5">
              <div className="font-bold text-primary">Thập Nhị Kiến Trừ — Trực {result.data.officer.name}</div>
              <p className="mt-1 mb-0 text-foreground">{result.data.officer.traditionalUsage}</p>
            </div>
            <div
              className={cn(
                'rounded-xl border p-3.5',
                result.data.clashesWithOwnerYearBranch
                  ? 'border-cinnabar/40 bg-cinnabar-soft/30'
                  : 'border-border bg-card-soft/40',
              )}
            >
              <div className="font-bold text-foreground">Đối chiếu tuổi mệnh chủ ({chart.pillars.year.label})</div>
              <p className="mt-1 mb-0 text-foreground">{result.data.ownerClashNote}</p>
            </div>
          </div>

          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 font-bold text-foreground">
              <Clock className="size-3.5 text-primary" />
              6 Giờ Hoàng Đạo trong ngày (Bảng Thanh Long Hoàng Đạo):
            </div>
            <div className="flex flex-wrap gap-2">
              {result.data.hoangDaoHours.map((h) => (
                <Badge key={h.branch} variant="outline" className="px-2.5 py-1 text-xs">
                  Giờ {h.branch} ({h.rangeLabel})
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card-soft/60 p-3 text-[0.72rem] text-muted-foreground">
            <div className="mb-1 inline-flex items-center gap-1 font-semibold text-foreground">
              <Info className="size-3.5 text-gold-soft" />
              Quy tắc áp dụng & Lưu ý thực tế
            </div>
            <div>Rules: <code>{result.data.rulesApplied.join(' · ')}</code></div>
            <div className="mt-1">{result.data.practicalReminder}</div>
          </div>

          <ModuleAiAdvisor
            mode="trach_nhat"
            scopeId={`${chart.chartId}_trachnhat_${year}-${month}-${day}`}
            subKey={`trachnhat_${purpose}`}
            title={`Luận Giải AI Trạch Nhật — Ngày ${day}/${month}/${year}`}
            subtitle="Giải thích rõ ý nghĩa Trực Kiến Trừ, tương quan tuổi mệnh chủ, khung Giờ Hoàng Đạo và việc nên làm/nên tránh theo mục đích thực tế."
            buttonLabel="Luận Ngày Giờ Cát Lành bằng AI"
            profileId={profileId}
            chartId={chart.chartId}
            targetYear={year}
            buildContext={() => buildTrachNhatContext(result.data!, chart)}
            userRequest={`Hãy giải thích chi tiết ngày ${day}/${month}/${year} cho việc "${result.data.purposeLabel}" đối chiếu với tuổi ${chart.pillars.year.label}, hướng dẫn chọn khung Giờ Hoàng Đạo và việc nên ưu tiên/tránh.`}
          />
        </div>
      )}
    </div>
  );
};

