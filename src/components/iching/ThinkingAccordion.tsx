import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

interface ThinkingAccordionProps {
  thinkingText: string;
  isThinkingActive: boolean;
}

export const ThinkingAccordion: React.FC<ThinkingAccordionProps> = ({
  thinkingText,
  isThinkingActive,
}) => {
  const [manualValue, setManualValue] = useState<string[] | null>(null);

  if (!thinkingText.trim() && !isThinkingActive) {
    return null;
  }

  // Open while actively thinking, auto-collapse neatly once writing main answer unless user toggled
  const openValues = manualValue !== null ? manualValue : isThinkingActive ? ['think'] : [];

  return (
    <div className="mb-5 overflow-hidden rounded-xl border border-border bg-card-soft/60 transition-colors">
      <Accordion
        value={openValues}
        onValueChange={(nextValue) => setManualValue(nextValue)}
      >
        <AccordionItem value="think" className="border-b-0">
          <AccordionTrigger className="px-4 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <span className="inline-flex items-center gap-2">
              <Sparkles
                aria-hidden="true"
                className={cn(
                  'size-3.5 text-gold-soft',
                  isThinkingActive && 'animate-spin motion-reduce:animate-none',
                )}
              />
              <span>
                {isThinkingActive
                  ? 'Quá trình suy luận nội tâm của AI (đang chiêm nghiệm tượng quẻ...)'
                  : 'Quá trình suy luận của AI (<think>)'}
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pt-0 pb-0">
            <div className="max-h-[260px] overflow-y-auto border-t border-border/60 py-3 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground italic">
              {thinkingText || 'Đang phân tích cấu trúc quẻ và đối chiếu cổ thư...'}
              {isThinkingActive && <span className="ink-cursor ml-1" />}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default React.memo(ThinkingAccordion);
