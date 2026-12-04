import React, { useMemo } from 'react';
import { BookOpen, Compass } from 'lucide-react';
import { computeManualHexagramState } from '../../utils/hexagram';
import { getHexagramFull } from '../../data/hexagramsFull';
import HexagramSvg from '../ui/HexagramSvg';
import { Button } from '@/components/ui/button';

interface HeroSectionProps {
  onCastingClick?: () => void;
  onManualClick?: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({ onCastingClick, onManualClick }) => {
  const sampleState = useMemo(
    () =>
      computeManualHexagramState(
        [9, 7, 7, 8, 8, 8], // Địa Thiên Thái (Hào Sơ Cửu động)
        'Giáp',
        'Chiêm nghiệm thời vận khởi đầu',
      ),
    [],
  );
  const sampleFull = getHexagramFull(sampleState.primaryInfo.no);

  return (
    <section
      id="home"
      className="section-anchor relative overflow-hidden border-b border-border py-14 md:py-22"
    >
      <div className="relative z-[2] mx-auto grid w-[min(var(--container),calc(100%-32px))] grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="reveal">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border-gold bg-card px-3.5 py-1.5 text-xs font-semibold tracking-wider text-gold-soft uppercase">
            <span className="seal-stamp size-5 text-[0.65rem]">道</span>
            <span>Tân Cổ Điển Á Đông · Luận Quẻ Bằng AI Cục Bộ</span>
          </div>

          <h1 className="m-0 max-w-[720px] font-heading text-[clamp(2.2rem,5vw,3.9rem)] leading-[1.14] font-bold tracking-tight text-foreground">
            Soi chiếu biến dịch bằng trí tuệ Chu Dịch & điển tịch cổ thư.
          </h1>

          <p className="mt-5 max-w-[640px] text-base leading-[1.82] text-muted-foreground md:text-[1.06rem]">
            Kết hợp hệ thống Lục Hào 64 quẻ, kho tri thức chọn lọc từ{' '}
            <strong className="font-medium text-foreground">
              Tứ Thư · Kinh Thi · Sở Từ · Mông Học
            </strong>{' '}
            và mô hình ngôn ngữ <strong className="font-medium text-foreground">Qwen (Ollama)</strong>{' '}
            chạy trực tiếp trên máy cá nhân — tĩnh tại, khách quan, không mê tín hóa.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              size="lg"
              className="h-12 rounded-xl bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90 dark:bg-gold dark:text-[#141210]"
              onClick={() => onCastingClick?.()}
            >
              <Compass className="mr-1.5 size-4" />
              Gieo quẻ Lục Hào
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
              Nhập quẻ đồng xu ngoài đời
            </Button>
          </div>
        </div>

        {/* Neo-Oriental Sample Hexagram Scroll Card */}
        <aside className="reveal oriental-card-gold p-6 md:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="m-0 text-[0.7rem] font-bold tracking-[0.18em] text-gold-soft uppercase">
                Tượng Quẻ Chiêm Nghiệm · Quẻ số {sampleState.primaryInfo.no}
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
        </aside>
      </div>
    </section>
  );
};

export default HeroSection;
