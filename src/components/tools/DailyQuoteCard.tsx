import React, { useMemo, useState } from 'react';
import { BookMarked, Check, Copy, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  QUOTE_CATEGORY_META,
  getDailyQuoteForDate,
  getRandomQuoteExcept,
  type DailyQuoteItem,
  type QuoteCategory,
} from '@/data/dailyQuotes';
import { useZenAudio } from '@/contexts/AudioContext';
import { RoyalCornerFiligree } from '@/components/ui/RoyalWatermarks';
import { cn } from '@/lib/utils';

export const DailyQuoteCard: React.FC<{ className?: string }> = ({ className }) => {
  const { playSfx } = useZenAudio();
  const dailyBundle = useMemo(() => getDailyQuoteForDate(new Date()), []);
  const [activeCategory, setActiveCategory] = useState<QuoteCategory | 'all'>('all');
  const [quote, setQuote] = useState<DailyQuoteItem>(dailyBundle.quote);
  const [isCustomPick, setIsCustomPick] = useState(false);
  const [copied, setCopied] = useState(false);

  const meta = QUOTE_CATEGORY_META[quote.category];

  const handleSwapQuote = (cat: QuoteCategory | 'all' = activeCategory) => {
    playSfx('click');
    setQuote(getRandomQuoteExcept(quote.id, cat));
    setIsCustomPick(true);
    setCopied(false);
  };

  const handleCopy = async () => {
    const text = `“${quote.content}”\n— ${quote.source}\n\nChiêm nghiệm: ${quote.reflection}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      playSfx('complete');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-label="Trích dẫn mỗi ngày"
      className={cn(
        'oriental-card-gold relative overflow-hidden p-5 sm:p-6',
        className,
      )}
    >
      {/* Subtle Royal Filigree & Calligraphy Watermark */}
      <RoyalCornerFiligree position="top-right" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -bottom-5 select-none font-cjk text-[7.5rem] leading-none text-gold/[0.055]"
      >
        {meta.sealChar}
      </span>

      <div className="relative space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-gold-soft uppercase">
              <BookMarked className="size-3.5 text-primary" aria-hidden="true" />
              Trích Dẫn Mỗi Ngày
            </span>
            <Badge variant="outline" className="text-[10px]">
              {meta.label}
            </Badge>
            {!isCustomPick && dailyBundle.occasionLabel && (
              <Badge variant="secondary" className="text-[10px]">
                {dailyBundle.occasionLabel}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'thi_ca', label: 'Thi ca' },
                { id: 'ca_dao', label: 'Ca dao' },
                { id: 'kinh_ke', label: 'Kinh kệ' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  if (cat.id === 'all' && !isCustomPick) return;
                  handleSwapQuote(cat.id);
                }}
                className={cn(
                  'min-h-[44px] rounded-lg px-3 text-xs font-medium transition-colors sm:min-h-[34px] sm:px-2.5 sm:text-[11px]',
                  activeCategory === cat.id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground',
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Poetic Quote Body */}
        <blockquote className="m-0 rounded-xl border border-border-gold/70 bg-background/75 px-4 py-4 sm:px-6 sm:py-5">
          <p className="m-0 whitespace-pre-line font-heading text-base leading-relaxed font-semibold text-foreground sm:text-lg">
            “{quote.content}”
          </p>
          <footer className="mt-2.5 text-xs font-semibold text-primary">
            — {quote.source}
          </footer>
        </blockquote>

        {/* Reflection + 2 Compact Action Buttons */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="m-0 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Chiêm nghiệm:</strong> {quote.reflection}
          </p>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleSwapQuote(activeCategory)}
              className="min-h-[44px] text-xs"
            >
              <RefreshCw className="mr-1.5 size-3.5 text-primary" />
              Đổi câu khác
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleCopy()}
              className="min-h-[44px] text-xs"
            >
              {copied ? (
                <Check className="mr-1.5 size-3.5 text-gold" />
              ) : (
                <Copy className="mr-1.5 size-3.5" />
              )}
              {copied ? 'Đã chép' : 'Sao chép'}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DailyQuoteCard;

