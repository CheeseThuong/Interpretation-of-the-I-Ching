import React, { useMemo } from 'react';
import { BookOpen, Compass, Sparkles } from 'lucide-react';
import { computeManualHexagramState } from '../../utils/hexagram';
import { computeDivinationCalendar } from '../../utils/lunarCalendar';
import { getHexagramFull } from '../../data/hexagramsFull';
import { trigrams } from '../../data/trigrams';
import HexagramSvg from '../ui/HexagramSvg';
import { Button } from '@/components/ui/button';
import { BlurFade } from '../ui/BlurFade';
import { SplitTextReveal } from '../ui/SplitTextReveal';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

interface HeroSectionProps {
  onTuViClick?: () => void;
  onCastingClick?: () => void;
  onManualClick?: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({
  onTuViClick,
  onCastingClick,
  onManualClick,
}) => {
  const calendarToday = useMemo(() => computeDivinationCalendar(new Date()), []);

  const sampleState = useMemo(
    () =>
      computeManualHexagramState(
        [9, 7, 7, 8, 8, 8], // Địa Thiên Thái (Hào Sơ Cửu động)
        calendarToday.dayStem,
        'Chiêm nghiệm thời vận khởi đầu',
      ),
    [calendarToday.dayStem],
  );
  const sampleFull = getHexagramFull(sampleState.primaryInfo.no);

  return (
    <section
      id="home"
      className="section-anchor relative overflow-hidden border-b border-border py-12 md:py-18"
    >
      <div className="relative z-[2] mx-auto w-[min(var(--container),calc(100%-32px))] space-y-12">
        {/* Top Hero Grid */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="reveal">
            <div className="mb-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-border-gold bg-card px-3.5 py-1.5 text-xs font-semibold tracking-wider text-gold-soft uppercase">
              <span className="seal-stamp size-5 text-[0.65rem]">道</span>
              <span>Thủy Mặc Hiện Đại · Lịch Can Chi: Ngày {calendarToday.dayCanChi}</span>
            </div>

            <h1 className="m-0 max-w-[720px] font-heading text-[clamp(2.15rem,4.8vw,3.75rem)] leading-[1.15] font-bold tracking-tight text-foreground">
              <SplitTextReveal text="Soi chiếu biến dịch bằng trí tuệ Chu Dịch & điển tịch cổ thư." />
            </h1>

            <p className="mt-5 max-w-[640px] text-base leading-[1.82] text-muted-foreground md:text-[1.05rem]">
              Kết hợp phép đoán <strong className="font-medium text-foreground">Chu Dịch Bản Nghĩa</strong>,
              thuật toán <strong className="font-medium text-foreground">Nạp Giáp · Dụng Thần · Tuần Không</strong>,
              kho tri thức <strong className="font-medium text-foreground">Tứ Thư · Kinh Thi · Sở Từ</strong> và
              mô hình AI <strong className="font-medium text-foreground">Qwen</strong> — tĩnh tại, minh triết, ứng dụng thực tế.
            </p>

            {/* Illustrated Shan-Shui Scroll Preview Banner */}
            <BlurFade delay={0.12} inView={false}>
              <div className="mt-6 overflow-hidden rounded-2xl border border-border-gold/60 bg-card shadow-[var(--shadow-card)]">
                <div className="relative aspect-[21/9] w-full overflow-hidden">
                  <img
                    src="/images/demo/hero-fuchun-scroll.jpg"
                    width={1280}
                    height={468}
                    decoding="async"
                    alt="Phú Xuân Sơn Cư Đồ (Hoàng Công Vọng, Public Domain) — Tranh thủy mặc sơn thủy cổ điển"
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03] dark:brightness-90 dark:contrast-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                  <div className="absolute right-3.5 bottom-2.5 left-3.5 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] font-medium text-[#F8F5EE]">
                    <span className="font-cjk tracking-widest">一陰一陽之謂道 · Phú Xuân Sơn Cư Đồ</span>
                    <span className="rounded bg-black/45 px-2 py-0.5 backdrop-blur-xs">
                      {calendarToday.solarTermHint}
                    </span>
                  </div>
                </div>
              </div>
            </BlurFade>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button
                size="lg"
                className="h-12 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-95"
                onClick={() => onTuViClick?.()}
              >
                <Sparkles className="mr-1.5 size-4" />
                Lập lá số Tử Vi
              </Button>
              <Button
                size="lg"
                className="h-12 rounded-xl bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
                onClick={() => onCastingClick?.()}
              >
                <Compass className="mr-1.5 size-4" />
                Gieo quẻ Lục Hào ngay
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-xl border-border-gold bg-card px-6 text-sm font-semibold text-foreground hover:bg-card-soft"
                onClick={(e) => {
                  e.preventDefault();
                  onManualClick?.();
                }}
              >
                <BookOpen className="mr-1.5 size-4 text-gold-soft" />
                Nhập 6 hào đồng xu ngoài đời
              </Button>
            </div>
          </div>

          {/* Right Column: Neo-Oriental Sample Hexagram Scroll Card */}
          <aside className="reveal oriental-card-gold p-6 md:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="m-0 text-[0.7rem] font-bold tracking-[0.18em] text-gold-soft uppercase">
                  Tượng Quẻ Khai Mở · Quẻ số {sampleState.primaryInfo.no}
                </p>
                <h2 className="mt-1 font-heading text-2xl font-bold text-foreground">
                  {sampleState.primaryInfo.name}
                </h2>
                {sampleFull?.chineseName && (
                  <p className="m-0 font-cjk text-sm text-muted-foreground">
                    {sampleFull.chineseName} · {sampleFull.pinyin}
                  </p>
                )}
              </div>
              <span className="seal-stamp size-11 text-xl">泰</span>
            </div>

            <div className="mx-auto my-4 max-w-[240px]">
              <HexagramSvg
                lines={sampleState.primaryLines}
                movingLines={sampleState.movingLines}
                coinValues={[9, 7, 7, 8, 8, 8]}
                size="md"
                ariaLabel="Hình quẻ Địa Thiên Thái"
              />
            </div>

            {sampleFull && (
              <div className="rounded-xl border border-border bg-card-soft/60 p-4">
                <p className="m-0 font-cjk text-base text-foreground">{sampleFull.imageZh}</p>
                <p className="mt-1.5 mb-0 text-sm leading-relaxed text-muted-foreground">
                  {sampleFull.image}
                </p>
              </div>
            )}

            {/* Today's Astronomical Stem-Branch Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Sparkles className="size-3.5 text-gold" />
                Tứ trụ hiện tại:
              </span>
              <span>
                Năm {calendarToday.yearCanChi} · Tháng {calendarToday.monthCanChi} · Ngày{' '}
                <strong className="text-foreground">{calendarToday.dayCanChi}</strong> (Không vong:{' '}
                {calendarToday.voidBranches.join('-')})
              </span>
            </div>
          </aside>
        </div>

        {/* Bottom Strip: 8 Trigrams (Bát Quái Cơ Bản) Showcase */}
        <div className="reveal rounded-2xl border border-border bg-card/80 p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
              Bát Quái Tượng Thiên Nhiên · Ngũ Hành Bản Thể
            </span>
            <span className="text-xs text-muted-foreground">
              Càn · Đoài · Ly · Chấn · Tốn · Khảm · Cấn · Khôn
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {trigrams.map((tri) => (
              <Tooltip key={tri.bits}>
                <TooltipTrigger
                  render={
                    <div className="flex cursor-help flex-col items-center rounded-xl border border-border bg-card-soft/45 px-2.5 py-3 text-center transition-colors hover:border-gold" />
                  }
                >
                  <span className="font-cjk text-2xl leading-none text-gold-soft">{tri.symbol}</span>
                  <span className="mt-1.5 font-heading text-sm font-bold text-foreground">
                    {tri.name}
                  </span>
                  <span className="text-[0.7rem] text-muted-foreground">
                    {tri.nature} · Hành {tri.element}
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <span>
                    Quẻ {tri.name} ({tri.bits}) · Tượng {tri.nature} · {tri.tone}
                  </span>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
