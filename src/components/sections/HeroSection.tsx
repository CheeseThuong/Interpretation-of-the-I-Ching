import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Database,
  Landmark,
  Layers,
  Scale,
  ScrollText,
} from 'lucide-react';
import { computeManualHexagramState } from '../../utils/hexagram';
import { computeDivinationCalendar } from '../../utils/lunarCalendar';
import { trigrams } from '../../data/trigrams';
import HexagramSvg from '../ui/HexagramSvg';
import { Button } from '@/components/ui/button';
import { BlurFade } from '../ui/BlurFade';
import { SplitTextReveal } from '../ui/SplitTextReveal';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import {
  RoyalCornerFiligree,
  ThienBanMandalaWatermark,
  TuongVanCornerWatermark,
} from '../ui/RoyalWatermarks';

const HERO_SAMPLE_HEXAGRAM_11 = {
  chineseName: '地天泰',
  pinyin: 'Dì Tiān Tài',
  imageZh: '天地交，泰；后以財成天地之道，輔相天地之宜，以左右民。',
  image:
    'Trời đất giao hòa là quẻ Thái; bậc quân vương thuận theo đạo trời đất mà điều hòa giúp đỡ muôn dân.',
} as const;

interface HeroSectionProps {
  onTuViClick?: () => void;
  onCastingClick?: () => void;
  onManualClick?: () => void;
  onLibraryClick?: () => void;
  onChiemNghiemClick?: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({
  onTuViClick,
  onCastingClick,
  onManualClick,
  onLibraryClick,
  onChiemNghiemClick,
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
  const sampleFull = HERO_SAMPLE_HEXAGRAM_11;

  const scholarModules = [
    {
      seal: '紫',
      tag: 'Mệnh Lý Trọng Tâm',
      title: 'Tử Vi Đẩu Số & Bát Tự',
      desc: 'Lập lá số 12 cung Nam Phái, biểu đồ liên cung, báo cáo 12 chương × 4 tầng, Hợp Bàn và Trạch Nhật.',
      icon: Landmark,
      action: onTuViClick,
    },
    {
      seal: '易',
      tag: 'Chiêm Nghiệm Cổ Điển',
      title: 'Kinh Dịch Lục Hào',
      desc: 'Gieo 3 đồng xu cổ hoặc nhập 6 hào thực tế, tự động an Nạp Giáp, Dụng Thần, Tuần Không và luận giải theo cổ thư.',
      icon: Compass,
      action: onCastingClick,
    },
    {
      seal: '奇',
      tag: 'Tượng Số & Thời Không',
      title: 'Mai Hoa & Kỳ Môn',
      desc: 'Khởi quẻ Thể Dụng Mai Hoa Dịch Số và an Thời gia Kỳ Môn Độn Giáp – Chuyển bàn tất định.',
      icon: Layers,
      action: onChiemNghiemClick,
    },
    {
      seal: '典',
      tag: 'Kho Tri Thức Kiểm Chứng',
      title: 'Thư Viện Cổ Thư',
      desc: 'Tra cứu xuyên ngôn ngữ Việt – Hán văn trên Chu Dịch, Tứ Thư, Kinh Thi, Sở Từ, Cổ Văn Quan Chỉ, Đường Thi.',
      icon: Database,
      action: onLibraryClick,
    },
  ];

  return (
    <section
      id="home"
      className="section-anchor editorial-hero-wash relative overflow-hidden border-b border-border py-10 md:py-16"
    >
      <TuongVanCornerWatermark position="top-left" className="opacity-[0.045] dark:opacity-[0.06]" />
      <TuongVanCornerWatermark position="bottom-right" className="opacity-[0.045] dark:opacity-[0.06]" />
      <ThienBanMandalaWatermark className="max-w-[520px] opacity-[0.04] dark:opacity-[0.05]" />
      <div className="relative z-[2] mx-auto w-[min(var(--container),calc(100%-24px))] space-y-12 sm:w-[min(var(--container),calc(100%-32px))]">
        {/* Top Hero Grid */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
          <div className="reveal min-w-0">
            <div className="mb-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-border-gold bg-card/90 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-gold-soft uppercase shadow-[0_2px_10px_rgba(32,46,41,0.04)]">
              <span className="seal-stamp size-5 shrink-0 text-[0.65rem]" aria-hidden="true">
                道
              </span>
              <span className="truncate">Thủy Mặc Học Thuật · Ngày {calendarToday.dayCanChi}</span>
            </div>

            <h1 className="m-0 max-w-[740px] font-heading text-[clamp(2rem,4.5vw,3.55rem)] leading-[1.16] font-bold tracking-[-0.02em] text-foreground">
              <SplitTextReveal text="Nghiên cứu mệnh lý & soi chiếu biến dịch bằng điển tịch cổ thư." />
            </h1>

            <p className="mt-5 max-w-[630px] text-[0.98rem] leading-[1.8] text-muted-foreground sm:text-[1.05rem]">
              Nền tảng học thuật hợp nhất <strong className="font-semibold text-foreground">Tử Vi Đẩu Số</strong>,{' '}
              <strong className="font-semibold text-foreground">Bát Tự Tứ Trụ</strong>,{' '}
              <strong className="font-semibold text-foreground">Kinh Dịch Lục Hào</strong>,{' '}
              <strong className="font-semibold text-foreground">Kho Cổ Thư</strong> và{' '}
              <strong className="font-semibold text-foreground">Hệ Thống Luận Giải Chuyên Sâu</strong> — minh bạch thuật toán,
              giải thích ngọn ngành dễ hiểu và tự động đồng bộ hồ sơ ngay trên thiết bị của bạn.
            </p>

            {/* Primary & Secondary Action Bar (single unmistakable primary CTA per UI/UX Pro Max) */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="h-12 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_6px_18px_rgba(158,27,27,0.24)] transition hover:opacity-92"
                onClick={() => onTuViClick?.()}
              >
                <Landmark className="mr-1.5 size-4" aria-hidden="true" />
                Lập lá số Tử Vi
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-xl border-border-gold bg-card px-5 text-sm font-semibold text-foreground transition hover:bg-card-soft"
                onClick={() => onCastingClick?.()}
              >
                <Compass className="mr-1.5 size-4 text-primary" aria-hidden="true" />
                Gieo quẻ Lục Hào
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-xl border-border bg-card/80 px-5 text-sm font-medium text-foreground transition hover:border-gold hover:bg-card-soft"
                onClick={() => onLibraryClick?.()}
              >
                <BookOpen className="mr-1.5 size-4 text-gold-soft" aria-hidden="true" />
                Thư viện cổ thư
              </Button>
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onManualClick?.();
                }}
                className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                <Scale className="size-3.5" aria-hidden="true" />
                Đã gieo đồng xu ngoài đời? Nhập nhanh 6 hào thủ công
              </button>
            </div>

            {/* Illustrated Shan-Shui Scroll Preview Banner */}
            <BlurFade delay={0.1} inView={false}>
              <div className="mt-6 overflow-hidden rounded-2xl border border-border-gold/65 bg-card shadow-[var(--shadow-card)]">
                <div className="relative aspect-[21/9] w-full overflow-hidden">
                  <img
                    src="/images/demo/hero-fuchun-scroll.jpg"
                    width={1280}
                    height={468}
                    decoding="async"
                    alt="Phú Xuân Sơn Cư Đồ (Hoàng Công Vọng, Public Domain) — Tranh thủy mặc sơn thủy cổ điển"
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03] dark:brightness-90 dark:contrast-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                  <div className="absolute right-3.5 bottom-2.5 left-3.5 flex flex-wrap items-center justify-between gap-2 text-[0.74rem] font-medium text-primary-foreground">
                    <span className="font-cjk tracking-widest">一陰一陽之謂道 · Phú Xuân Sơn Cư Đồ</span>
                    <span className="rounded-md bg-black/50 px-2.5 py-0.5 backdrop-blur-xs">
                      {calendarToday.solarTermHint}
                    </span>
                  </div>
                </div>
              </div>
            </BlurFade>
          </div>

          {/* Right Column: Neo-Oriental Sample Hexagram Scroll Card */}
          <aside className="reveal oriental-card-gold relative overflow-hidden p-5 sm:p-7">
            <RoyalCornerFiligree position="top-right" />
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div className="min-w-0">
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
              <span className="seal-stamp size-11 shrink-0 text-xl" aria-hidden="true">
                泰
              </span>
            </div>

            <div className="mx-auto my-5 max-w-[230px]">
              <HexagramSvg
                lines={sampleState.primaryLines}
                movingLines={sampleState.movingLines}
                coinValues={[9, 7, 7, 8, 8, 8]}
                size="md"
                ariaLabel="Hình quẻ Địa Thiên Thái"
              />
            </div>

            {sampleFull && (
              <div className="rounded-xl border border-border bg-card-soft/65 p-4">
                <p className="m-0 font-cjk text-base text-foreground">{sampleFull.imageZh}</p>
                <p className="mt-1.5 mb-0 text-sm leading-relaxed text-muted-foreground">
                  {sampleFull.image}
                </p>
              </div>
            )}

            {/* Today's Astronomical Stem-Branch Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <ScrollText className="size-3.5 text-gold" aria-hidden="true" />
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

        {/* Scholar Suite Quick-Access Modules (Editorial 4-Card Strip) */}
        <div className="reveal grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {scholarModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={() => mod.action?.()}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 text-left shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-200 hover:border-border-gold hover:shadow-[var(--shadow-soft)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="seal-stamp size-8 text-sm" aria-hidden="true">
                      {mod.seal}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card-soft px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      <Icon className="size-3 text-primary" aria-hidden="true" />
                      {mod.tag}
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-heading text-base font-bold text-foreground transition-colors group-hover:text-primary">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 mb-0 text-xs leading-relaxed text-muted-foreground">
                    {mod.desc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  Mở không gian nghiên cứu
                  <ArrowRight
                    className="size-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Strip: 8 Trigrams (Bát Quái Cơ Bản) Showcase */}
        <div className="reveal rounded-2xl border border-border bg-card/85 p-5 shadow-[var(--shadow-card)]">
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
                    <button
                      type="button"
                      aria-label={`Quẻ ${tri.name} (${tri.nature}, hành ${tri.element})`}
                      className="flex cursor-help flex-col items-center rounded-xl border border-border bg-card-soft/50 px-2.5 py-3 text-center transition-colors hover:border-gold"
                    />
                  }
                >
                  <span className="font-cjk text-2xl leading-none text-gold-soft" aria-hidden="true">
                    {tri.symbol}
                  </span>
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
