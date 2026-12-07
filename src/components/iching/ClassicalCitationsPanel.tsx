import React, { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import type { RagCitation } from '../../types/rag';
import { cn } from '@/lib/utils';

interface ClassicalCitationsPanelProps {
  citations: RagCitation[];
}

export const ClassicalCitationsPanel: React.FC<ClassicalCitationsPanelProps> = ({
  citations,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(
    citations.find((c) => c.category === 'classical_reference')?.id ?? citations[0]?.id ?? null,
  );

  const classicalRefs = citations.filter((c) => c.category === 'classical_reference');
  if (classicalRefs.length === 0) return null;

  return (
    <div className="mt-6 rounded-2xl border border-border-gold/60 bg-card p-5">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="seal-stamp size-7 text-xs">典</span>
          <div>
            <h4 className="m-0 font-heading text-base font-bold text-foreground">
              Nguồn Cổ Thư Tham Chiếu (RAG)
            </h4>
            <p className="m-0 text-xs text-muted-foreground">
              Trích xuất ngữ nghĩa trực tiếp từ kho Tứ Thư · Kinh Thi · Sở Từ · Mông Học (`chinese-poetry`)
            </p>
          </div>
        </div>
        <span className="rounded-full border border-border-gold bg-card-soft px-2.5 py-0.5 text-[0.7rem] font-semibold text-gold-soft">
          {classicalRefs.length} điển tịch
        </span>
      </div>

      <div className="divide-y divide-border rounded-xl border border-border bg-card-soft/45">
        {classicalRefs.map((item) => {
          const isOpen = expandedId === item.id;
          return (
            <div key={item.id} className="transition-colors">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-card-soft/80"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-gold-soft">
                      <BookOpen className="size-3.5" />
                      {item.source_book}
                    </span>
                    <span className="text-xs text-muted-foreground">· {item.chapter}</span>
                  </div>
                  <p className="mt-0.5 truncate font-cjk text-sm text-foreground/90">
                    {item.content_zh}
                  </p>
                </div>
                <ChevronDown
                  className={cn(
                    'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>

              {isOpen && (
                <div className="border-t border-border/60 bg-background/60 px-4 py-3.5">
                  <p className="m-0 font-cjk text-[1.02rem] leading-loose text-foreground">
                    {item.content_zh}
                  </p>
                  {item.content_vi && (
                    <p className="mt-2 mb-0 text-xs leading-relaxed text-muted-foreground">
                      <strong className="text-foreground/80">Gợi mở: </strong>
                      {item.content_vi}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {item.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-md border border-border bg-card-soft px-2 py-0.5 text-[0.68rem] text-muted-foreground"
                      >
                        #{kw}
                      </span>
                    ))}
                    {item.score > 0 && (
                      <span className="ml-auto text-[0.68rem] text-muted-foreground">
                        Độ khớp: {(Math.min(0.99, item.score) * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default React.memo(ClassicalCitationsPanel);

