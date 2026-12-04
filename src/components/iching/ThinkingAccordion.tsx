import React, { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ThinkingAccordionProps {
  thinkingText: string;
  isThinkingActive: boolean;
}

export const ThinkingAccordion: React.FC<ThinkingAccordionProps> = ({
  thinkingText,
  isThinkingActive,
}) => {
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);

  if (!thinkingText.trim() && !isThinkingActive) {
    return null;
  }

  // Open while actively thinking, auto-collapse neatly once writing main answer unless user toggled
  const isOpen = manualOpen !== null ? manualOpen : isThinkingActive;

  return (
    <div className="mb-5 overflow-hidden rounded-xl border border-border bg-card-soft/60 transition-colors">
      <button
        type="button"
        onClick={() => setManualOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <span className="inline-flex items-center gap-2">
          <Sparkles
            className={cn(
              'size-3.5 text-gold-soft',
              isThinkingActive && 'animate-spin',
            )}
          />
          <span>
            {isThinkingActive
              ? 'Quá trình suy luận nội tâm của AI (đang chiêm nghiệm tượng quẻ...)'
              : 'Quá trình suy luận của AI'}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {isOpen && (
        <div className="max-h-[260px] overflow-y-auto border-t border-border/60 px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground italic">
          {thinkingText || 'Đang phân tích cấu trúc quẻ và đối chiếu cổ thư...'}
          {isThinkingActive && <span className="ink-cursor ml-1" />}
        </div>
      )}
    </div>
  );
};

export default ThinkingAccordion;

