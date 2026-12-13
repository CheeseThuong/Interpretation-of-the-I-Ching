import React, { useMemo, useState } from 'react';
import { Compass, Grid3X3, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { castMeiHua, type MeiHuaCastMethod } from '@/lib/meihua/meihuaEngine';
import { castQiMenBoard } from '@/lib/qimen/qimenEngine';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildMeiHuaContext, buildQiMenContext } from '@/lib/ai/ziweiContextBuilder';
import { cn } from '@/lib/utils';

/** Luo Shu 3×3 visual layout: Top (4, 9, 2), Mid (3, 5, 7), Bottom (8, 1, 6). */
const LUO_SHU_DISPLAY_ORDER = [4, 9, 2, 3, 5, 7, 8, 1, 6] as const;

const DivinationExpansionPage: React.FC = () => {
  const now = new Date();
  const [moduleTab, setModuleTab] = useState<'meihua' | 'qimen'>('meihua');

  // Shared timestamp controls
  const [day, setDay] = useState(now.getDate());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [hour, setHour] = useState(now.getHours());
  const [minute, setMinute] = useState(now.getMinutes());

  // Mai Hoa inputs
  const [mhMethod, setMhMethod] = useState<MeiHuaCastMethod>('time');
  const [mhQuestion, setMhQuestion] = useState('');
  const [num1, setNum1] = useState(3);
  const [num2, setNum2] = useState(7);
  const [num3, setNum3] = useState(5);
  const [ngoaiUng, setNgoaiUng] = useState('');

  const mhResult = useMemo(() => {
    try {
      return {
        data: castMeiHua({
          method: mhMethod,
          question: mhQuestion,
          year,
          month,
          day,
          hour,
          minute,
          num1,
          num2,
          num3,
          ngoaiUng,
        }),
        error: null,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Dữ liệu ngày giờ chưa hợp lệ.' };
    }
  }, [mhMethod, mhQuestion, year, month, day, hour, minute, num1, num2, num3, ngoaiUng]);

  const qmResult = useMemo(() => {
    try {
      return {
        data: castQiMenBoard({ year, month, day, hour, minute }),
        error: null,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Dữ liệu ngày giờ chưa hợp lệ.' };
    }
  }, [year, month, day, hour, minute]);

  return (
    <div className="fade-in mx-auto w-[min(1280px,calc(100%-24px))] space-y-6 py-8">
      {/* Header & Module Switcher */}
      <div className="oriental-card-gold flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
            <span className="seal-stamp size-5 text-[0.65rem]">占</span>
            <span>Chiêm Nghiệm Mở Rộng · Thuật Toán Xác Minh Độc Lập</span>
          </div>
          <h1 className="m-0 font-heading text-2xl font-bold text-foreground">
            Mai Hoa Dịch Số & Thời Gia Kỳ Môn Độn Giáp
          </h1>
          <p className="mt-1 mb-0 text-xs text-muted-foreground">
            Tính toán hoàn toàn deterministic (không dùng mock) theo quy ước Thiệu Khang Tiết (Mai Hoa) và Sách Bổ Chuyển Bàn (Kỳ Môn).
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-card-soft p-1">
          <button
            type="button"
            onClick={() => setModuleTab('meihua')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors',
              moduleTab === 'meihua'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Sparkles className="size-3.5" />
            Mai Hoa Dịch Số
          </button>
          <button
            type="button"
            onClick={() => setModuleTab('qimen')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors',
              moduleTab === 'qimen'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Grid3X3 className="size-3.5" />
            Kỳ Môn Độn Giáp (Chuyển Bàn)
          </button>
        </div>
      </div>

      {/* Shared Date/Time Bar */}
      <div className="oriental-card grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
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
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Giờ (0–23)</label>
          <Input type="number" min={0} max={23} value={hour} onChange={(e) => setHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))} className="h-9 text-xs" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Phút (0–59)</label>
          <Input type="number" min={0} max={59} value={minute} onChange={(e) => setMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))} className="h-9 text-xs" />
        </div>
      </div>

      {/* MAI HOA VIEW */}
      {moduleTab === 'meihua' && (
        <div className="space-y-5">
          <div className="oriental-card space-y-4 p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-foreground">Phương pháp khởi quẻ Mai Hoa</span>
              <div className="inline-flex gap-1.5">
                {(
                  [
                    { id: 'time', label: 'Theo thời gian (Niên–Nguyệt–Nhật–Thời)' },
                    { id: 'numbers', label: 'Theo con số (Tiên Thiên số)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMhMethod(m.id)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 font-semibold',
                      mhMethod === m.id
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Câu hỏi chiêm nghiệm</label>
                <Input
                  placeholder="VD: Tiến độ dự án trong quý tới có thuận lợi không?"
                  value={mhQuestion}
                  onChange={(e) => setMhQuestion(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Ngoại ứng (tùy chọn — sự vật/âm thanh quan sát được)</label>
                <Input
                  placeholder="VD: Gió thổi từ hướng Đông, chuông reo..."
                  value={ngoaiUng}
                  onChange={(e) => setNgoaiUng(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {mhMethod === 'numbers' && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Số Thượng Quái</label>
                  <Input type="number" min={1} value={num1} onChange={(e) => setNum1(Math.max(1, Number(e.target.value) || 1))} className="h-9 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Số Hạ Quái</label>
                  <Input type="number" min={1} value={num2} onChange={(e) => setNum2(Math.max(1, Number(e.target.value) || 1))} className="h-9 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Số phụ (tính Hào động)</label>
                  <Input type="number" min={1} value={num3} onChange={(e) => setNum3(Math.max(1, Number(e.target.value) || 1))} className="h-9 text-xs" />
                </div>
              </div>
            )}
          </div>

          {mhResult.data && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {(
                  [
                    { label: 'Quẻ Chủ (Bản Quái)', hex: mhResult.data.primary, accent: 'border-primary' },
                    { label: 'Quẻ Hỗ (Diễn Tiến Giữa)', hex: mhResult.data.nuclear, accent: 'border-gold' },
                    { label: 'Quẻ Biến (Kết Cục)', hex: mhResult.data.changed, accent: 'border-cinnabar/50' },
                  ] as const
                ).map((card) => (
                  <div key={card.label} className={cn('oriental-card space-y-2 p-5 text-xs', card.accent)}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gold-soft uppercase">{card.label}</span>
                      <Badge variant="outline">Quẻ #{card.hex.no}</Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-cjk text-4xl leading-none text-foreground">{card.hex.symbol}</span>
                      <div>
                        <div className="font-heading text-lg font-bold text-foreground">{card.hex.name}</div>
                        <div className="text-muted-foreground">
                          Thượng {card.hex.upper.name} ({card.hex.upper.element}) / Hạ {card.hex.lower.name} ({card.hex.lower.element})
                        </div>
                      </div>
                    </div>
                    {card.hex.judgment && (
                      <p className="m-0 rounded-lg bg-card-soft/60 p-2.5 text-muted-foreground">
                        {card.hex.judgment}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="oriental-card-gold space-y-3 p-5 text-xs leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                    Phân Tích Thể – Dụng & Vượng Suy (Hào Động: Hào {mhResult.data.movingLine})
                  </h3>
                  <Badge variant="default">
                    Thể: {mhResult.data.theDung.theTrigram.name} ({mhResult.data.theDung.theTrigram.element} ·{' '}
                    {mhResult.data.theDung.theSeasonalStrength})
                  </Badge>
                </div>
                <p className="m-0 text-foreground">{mhResult.data.theDung.qualitativeAssessment}</p>
                <div className="grid grid-cols-1 gap-2 text-muted-foreground md:grid-cols-2">
                  <div>
                    <strong>Phương vị Hậu Thiên (Thể / Dụng):</strong>{' '}
                    {mhResult.data.theDung.theTrigram.directionHauThien} /{' '}
                    {mhResult.data.theDung.dungTrigram.directionHauThien}
                  </div>
                  <div>
                    <strong>Lịch pháp:</strong> {mhResult.data.calendarContext.lunarLabel} · Giờ{' '}
                    {mhResult.data.calendarContext.hourBranch} · {mhResult.data.calendarContext.seasonLabel}
                  </div>
                </div>
                {mhResult.data.ngoaiUngNote && (
                  <div className="rounded-lg border border-border bg-card p-2.5 text-foreground">
                    <strong>Ngoại ứng ghi nhận:</strong> {mhResult.data.ngoaiUngNote}
                  </div>
                )}
              </div>

              <ModuleAiAdvisor
                mode="meihua"
                scopeId={`meihua_${mhResult.data.primary.no}_${mhResult.data.movingLine}_${year}-${month}-${day}-${hour}`}
                subKey={`mh_${mhMethod}`}
                title={`Luận Giải AI Mai Hoa Dịch Số — Quẻ ${mhResult.data.primary.name}`}
                subtitle="Giải thích rõ Quẻ Bản – Quẻ Hỗ – Quẻ Biến, cơ chế sinh khắc Thể – Dụng theo khí tiết bốn mùa và lời khuyên hành động thực tế."
                buttonLabel="Luận Quẻ Mai Hoa bằng AI"
                targetYear={year}
                buildContext={() => buildMeiHuaContext(mhResult.data!, mhQuestion)}
                userRequest={`Hãy luận giải ngọn ngành quẻ Mai Hoa ${mhResult.data.primary.name} (động hào ${mhResult.data.movingLine}, biến ${mhResult.data.changed.name}) cho câu hỏi: "${mhQuestion.trim() || 'Chiêm nghiệm diễn biến sự việc hiện tại'}".`}
              />
            </>
          )}
        </div>
      )}

      {/* QI MEN DUN JIA VIEW */}
      {moduleTab === 'qimen' && qmResult.data && (
        <div className="space-y-5">
          <div className="oriental-card-gold flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-heading text-lg font-bold text-foreground">
                <Compass className="size-4 text-primary" />
                {qmResult.data.dunType} Cục {qmResult.data.juNumber} · {qmResult.data.yuanName} ({qmResult.data.solarTerm})
              </div>
              <div className="text-muted-foreground">
                Tứ Trụ: <strong>{qmResult.data.pillars.year}</strong> ·{' '}
                <strong>{qmResult.data.pillars.month}</strong> ·{' '}
                <strong>{qmResult.data.pillars.day}</strong> ·{' '}
                <strong>{qmResult.data.pillars.hour}</strong> | Tuần Thủ:{' '}
                <strong>
                  {qmResult.data.xunShou} ({qmResult.data.xunShouHiddenStem})
                </strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="default">Trực Phù: {qmResult.data.zhiFuStar}</Badge>
              <Badge variant="outline">Trực Sử: {qmResult.data.zhiShiDoor}</Badge>
            </div>
          </div>

          {/* 3×3 Luo Shu Nine Palaces Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {LUO_SHU_DISPLAY_ORDER.map((palaceNum) => {
              const cell = qmResult.data!.palaces.find((p) => p.palaceNumber === palaceNum)!;
              const isCenter = palaceNum === 5;
              return (
                <div
                  key={palaceNum}
                  className={cn(
                    'oriental-card flex min-h-[155px] flex-col justify-between p-4 text-xs',
                    isCenter && 'border-dashed bg-card-soft/60',
                    cell.isZhiFuPalace && 'border-2 border-primary bg-primary/10',
                    cell.isZhiShiPalace && !cell.isZhiFuPalace && 'border-border-gold bg-accent/35',
                  )}
                >
                  <div className="flex items-start justify-between gap-1 border-b border-border/70 pb-1.5">
                    <div>
                      <span className="font-heading text-sm font-bold text-foreground">
                        Cung {cell.palaceNumber} · {cell.trigram}
                      </span>
                      <span className="ml-1.5 text-[0.7rem] text-muted-foreground">
                        ({cell.direction} · {cell.element})
                      </span>
                    </div>
                    <span className="font-semibold text-gold-soft">{cell.deity}</span>
                  </div>

                  <div className="my-2 grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[0.68rem] text-muted-foreground">Cửu Tinh</div>
                      <div className="font-bold text-foreground">{cell.star}</div>
                    </div>
                    <div>
                      <div className="text-[0.68rem] text-muted-foreground">Bát Môn</div>
                      <div className="font-bold text-primary">{cell.door}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-1.5">
                    <div className="flex gap-2">
                      <span>
                        Thiên: <strong>{cell.heavenStem ?? '—'}</strong>
                      </span>
                      <span>
                        Địa: <strong>{cell.earthStem}</strong>
                      </span>
                    </div>
                    <div className="flex gap-1">
                      {cell.isZhiFuPalace && <Badge variant="default" className="text-[0.6rem]">Trực Phù</Badge>}
                      {cell.isZhiShiPalace && <Badge variant="outline" className="text-[0.6rem]">Trực Sử</Badge>}
                      {cell.hasSanQi && <Badge variant="secondary" className="text-[0.6rem]">Tam Kỳ</Badge>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {qmResult.data.detectedPatterns.length > 0 && (
            <div className="oriental-card space-y-1.5 p-4 text-xs">
              <div className="font-bold text-foreground">Cách Cục Kỳ Môn Phát Hiện:</div>
              <ul className="m-0 list-disc space-y-1 pl-5 text-muted-foreground">
                {qmResult.data.detectedPatterns.map((pat, i) => (
                  <li key={i}>{pat}</li>
                ))}
              </ul>
            </div>
          )}

          <ModuleAiAdvisor
            mode="qimen"
            scopeId={`qimen_${year}-${month}-${day}-${hour}_${qmResult.data.dunType}_${qmResult.data.juNumber}`}
            subKey="qimen_board"
            title={`Luận Giải AI Kỳ Môn Độn Giáp — ${qmResult.data.dunType} Cục ${qmResult.data.juNumber}`}
            subtitle="Giải mã dễ hiểu Trực Phù, Trực Sử, Tam Cát Môn (Khai – Hưu – Sinh), Cửu Tinh, Bát Thần và phương vị thuận lợi theo thời điểm."
            buttonLabel="Luận Bàn Kỳ Môn bằng AI"
            targetYear={year}
            buildContext={() => buildQiMenContext(qmResult.data!, mhQuestion)}
            userRequest={`Hãy luận giải cục diện Thời gia Kỳ Môn Độn Giáp (${qmResult.data.dunType} Cục ${qmResult.data.juNumber}, Trực Phù ${qmResult.data.zhiFuStar}, Trực Sử ${qmResult.data.zhiShiDoor}) sang ngôn ngữ dễ hiểu, nêu rõ thời cơ, phương vị tốt và điều cần tránh.`}
          />
        </div>
      )}
    </div>
  );
};

export default DivinationExpansionPage;

