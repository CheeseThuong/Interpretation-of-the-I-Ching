import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Download, Image as ImageIcon } from 'lucide-react';
import type { HexagramFull, LineDetail, ManualHexagramState } from '../../types';
import { getHexagramFull } from '../../data/hexagramsFull';
import { downloadPng, downloadSvg } from '../../utils/export';
import HexagramSvg from '../ui/HexagramSvg';
import { cn } from '@/lib/utils';

interface HexagramClassicalPanelProps {
  state: ManualHexagramState;
  coinValues?: number[];
  primaryFull?: HexagramFull;
  changedFull?: HexagramFull;
}

type DiagramView = 'dual' | 'primary' | 'changed' | 'nuclear';

const LucHaoCompactTable: React.FC<{ title: string; details: LineDetail[] }> = ({
  title,
  details,
}) => (
  <div className="overflow-x-auto rounded-xl border border-border bg-background/70">
    <table className="w-full min-w-[380px] text-left text-xs">
      <caption className="border-b border-border bg-card-soft px-3 py-2 text-left font-semibold text-foreground">
        {title}
      </caption>
      <thead>
        <tr className="border-b border-border/80 bg-card-soft/50 text-[0.7rem] text-muted-foreground">
          <th className="px-2.5 py-1.5">Hào</th>
          <th className="px-2.5 py-1.5">Âm/Dương</th>
          <th className="px-2.5 py-1.5">Thế/Ứng</th>
          <th className="px-2.5 py-1.5">Lục Thân</th>
          <th className="px-2.5 py-1.5">Can Chi</th>
          <th className="px-2.5 py-1.5">Lục Thú</th>
        </tr>
      </thead>
      <tbody>
        {[...details].reverse().map((row) => (
          <tr
            key={row.lineNo}
            className={cn(
              'border-b border-border/50 last:border-b-0',
              row.moving && 'bg-cinnabar-soft font-semibold text-cinnabar-text',
            )}
          >
            <td className="px-2.5 py-1.5">Hào {row.lineNo}</td>
            <td className="px-2.5 py-1.5 font-mono">
              {row.lineType === 'yang' ? '━━━' : '━ ━'}
              {row.moving ? ' •' : ''}
            </td>
            <td className="px-2.5 py-1.5">{row.selfOrResponse}</td>
            <td className="px-2.5 py-1.5">{row.lucThan}</td>
            <td className="px-2.5 py-1.5">{row.canChi}</td>
            <td className="px-2.5 py-1.5">{row.lucThu}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const HexagramClassicalPanel: React.FC<HexagramClassicalPanelProps> = ({
  state,
  coinValues,
  primaryFull,
  changedFull,
}) => {
  const hasMoving = state.movingLines.length > 0;
  const [view, setView] = useState<DiagramView>(hasMoving ? 'dual' : 'primary');
  const [showAllLines, setShowAllLines] = useState(false);
  const [showNajiaTable, setShowNajiaTable] = useState(false);

  const nuclearFull = getHexagramFull(state.nuclearInfo.no);

  const selfLine = state.primaryDetails.find((d) => d.selfOrResponse === 'Thế')?.lineNo;
  const responseLine = state.primaryDetails.find((d) => d.selfOrResponse === 'Ứng')?.lineNo;

  const movingLineEntries = (primaryFull?.lines ?? []).filter((l) =>
    state.movingLines.includes(l.lineNo),
  );

  return (
    <div className="space-y-5">
      {/* 1. Hexagram SVG Diagram & Morphing Card */}
      <div className="oriental-card-gold p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
          <div className="flex items-center gap-2">
            <span className="seal-stamp size-7 text-xs">卦</span>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-soft">
              Tượng Quẻ Lục Hào
            </span>
          </div>

          {/* Smooth View Switcher */}
          <div className="inline-flex rounded-lg border border-border bg-card-soft p-0.5 text-xs">
            {hasMoving && (
              <button
                type="button"
                onClick={() => setView('dual')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-medium transition-colors',
                  view === 'dual'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Chủ → Biến
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('primary')}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium transition-colors',
                view === 'primary'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Quẻ Chủ
            </button>
            {hasMoving && (
              <button
                type="button"
                onClick={() => setView('changed')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-medium transition-colors',
                  view === 'changed'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Quẻ Biến
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('nuclear')}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium transition-colors',
                view === 'nuclear'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Quẻ Hỗ
            </button>
          </div>
        </div>

        {/* Dual Transition View (Quẻ Chủ -> Quẻ Biến) */}
        {view === 'dual' && hasMoving ? (
          <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            {/* Primary */}
            <div className="rounded-xl border border-border bg-card-soft/45 p-3.5 text-center">
              <span className="text-[0.68rem] font-semibold uppercase tracking-widest text-gold-soft">
                Quẻ Chủ · Số {state.primaryInfo.no}
              </span>
              <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
                {state.primaryInfo.name}
              </h3>
              {primaryFull?.chineseName && (
                <p className="m-0 font-cjk text-sm text-muted-foreground">
                  {primaryFull.symbol} {primaryFull.chineseName}
                </p>
              )}
              <div className="mx-auto mt-2 max-w-[185px]">
                <HexagramSvg
                  lines={state.primaryLines}
                  movingLines={state.movingLines}
                  coinValues={coinValues}
                  size="sm"
                  ariaLabel={`Quẻ chủ ${state.primaryInfo.name}`}
                />
              </div>
              <p className="mt-1 mb-0 text-[0.7rem] text-muted-foreground">
                Thượng {state.upper.name} ({state.upper.nature}) · Hạ {state.lower.name} ({state.lower.nature})
              </p>
            </div>

            {/* Arrow */}
            <div className="flex flex-col items-center justify-center py-1 text-cinnabar-text">
              <ArrowRight className="size-5 rotate-90 sm:rotate-0" />
              <span className="mt-0.5 text-[0.65rem] font-bold">
                Động {state.movingLines.join(',')}
              </span>
            </div>

            {/* Changed */}
            <div className="rounded-xl border border-border bg-card-soft/45 p-3.5 text-center">
              <span className="text-[0.68rem] font-semibold uppercase tracking-widest text-muted-foreground">
                Quẻ Biến · Số {state.changedInfo.no}
              </span>
              <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
                {state.changedInfo.name}
              </h3>
              {changedFull?.chineseName && (
                <p className="m-0 font-cjk text-sm text-muted-foreground">
                  {changedFull.symbol} {changedFull.chineseName}
                </p>
              )}
              <div className="mx-auto mt-2 max-w-[185px]">
                <HexagramSvg
                  lines={state.changedLines}
                  size="sm"
                  ariaLabel={`Quẻ biến ${state.changedInfo.name}`}
                />
              </div>
              <p className="mt-1 mb-0 text-[0.7rem] text-muted-foreground">
                Thượng {state.changedUpper.name} · Hạ {state.changedLower.name}
              </p>
            </div>
          </div>
        ) : (
          /* Single Detailed SVG View (Primary / Changed / Nuclear) */
          <div className="mt-4 rounded-xl border border-border bg-card-soft/45 p-4 text-center">
            {(() => {
              const activeInfo =
                view === 'changed'
                  ? state.changedInfo
                  : view === 'nuclear'
                    ? state.nuclearInfo
                    : state.primaryInfo;
              const activeFull =
                view === 'changed'
                  ? changedFull
                  : view === 'nuclear'
                    ? nuclearFull
                    : primaryFull;
              const activeLines =
                view === 'changed'
                  ? state.changedLines
                  : view === 'nuclear'
                    ? state.nuclearLines
                    : state.primaryLines;
              const activeMoving = view === 'primary' ? state.movingLines : [];

              return (
                <>
                  <span className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-gold-soft">
                    {view === 'changed'
                      ? 'Quẻ Biến'
                      : view === 'nuclear'
                        ? 'Quẻ Hỗ (Nội Tình)'
                        : 'Quẻ Chủ'}{' '}
                    · Số {activeInfo.no}
                  </span>
                  <h3 className="mt-1 font-heading text-2xl font-bold text-foreground">
                    {activeInfo.name}
                  </h3>
                  {activeFull?.chineseName && (
                    <p className="mt-0.5 font-cjk text-base text-muted-foreground">
                      {activeFull.symbol} {activeFull.chineseName}{' '}
                      {activeFull.pinyin ? `(${activeFull.pinyin})` : ''}
                    </p>
                  )}
                  <div className="mx-auto my-3 max-w-[260px]">
                    <HexagramSvg
                      lines={activeLines}
                      movingLines={activeMoving}
                      coinValues={view === 'primary' ? coinValues : undefined}
                      selfLine={view === 'primary' ? selfLine : undefined}
                      responseLine={view === 'primary' ? responseLine : undefined}
                      size="md"
                    />
                  </div>
                  <p className="m-0 text-xs text-muted-foreground">
                    Cung {activeInfo.palace} ({activeInfo.palaceElement}) · {activeInfo.palaceStage}
                  </p>
                </>
              );
            })()}
          </div>
        )}

        {/* Metadata & Export Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span>
            Cung {state.primaryInfo.palace} ({state.primaryInfo.palaceElement}) ·{' '}
            {hasMoving
              ? `Hào động: ${state.movingLines.map((n) => `Hào ${n}`).join(', ')}`
              : 'Quẻ tĩnh (không hào động)'}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => downloadSvg(state)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[0.72rem] font-medium text-foreground hover:border-gold"
            >
              <Download className="size-3" />
              SVG
            </button>
            <button
              type="button"
              onClick={() => downloadPng(state)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[0.72rem] font-medium text-foreground hover:border-gold"
            >
              <ImageIcon className="size-3" />
              PNG
            </button>
          </div>
        </div>
      </div>

      {/* 2. Classical Texts (Thoán Từ, Đại Tượng Truyện, Hào Động) */}
      <div className="oriental-card p-5 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-border pb-3">
          <span className="seal-stamp size-7 text-xs">經</span>
          <div>
            <h4 className="m-0 font-heading text-base font-bold text-foreground">
              Kinh Văn Gốc · {state.primaryInfo.name}
            </h4>
            <p className="m-0 text-xs text-muted-foreground">
              Thoán từ, Đại Tượng truyện & Hào từ Chu Dịch (hoạt động độc lập không cần AI)
            </p>
          </div>
        </div>

        {/* Thoán Từ */}
        {primaryFull && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-border bg-card-soft/50 p-3.5">
              <div className="mb-1 text-[0.7rem] font-bold uppercase tracking-wider text-gold-soft">
                Quái Từ / Thoán Từ (卦辭)
              </div>
              {primaryFull.judgmentZh && (
                <p className="m-0 font-cjk text-base leading-relaxed text-foreground">
                  {primaryFull.judgmentZh}
                </p>
              )}
              <p className="mt-1 mb-0 leading-relaxed text-muted-foreground">
                {primaryFull.judgment}
              </p>
            </div>

            {/* Đại Tượng Truyện */}
            <div className="rounded-xl border border-border bg-card-soft/50 p-3.5">
              <div className="mb-1 text-[0.7rem] font-bold uppercase tracking-wider text-gold-soft">
                Đại Tượng Truyện (大象)
              </div>
              {primaryFull.imageZh && (
                <p className="m-0 font-cjk text-base leading-relaxed text-foreground">
                  {primaryFull.imageZh}
                </p>
              )}
              <p className="mt-1 mb-0 leading-relaxed text-muted-foreground">
                {primaryFull.image}
              </p>
            </div>

            {primaryFull.overallMeaning && (
              <p className="m-0 text-sm leading-relaxed text-foreground/90">
                {primaryFull.overallMeaning}
              </p>
            )}
          </div>
        )}

        {/* Moving Lines Highlighted in Cinnabar */}
        {movingLineEntries.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="text-xs font-bold uppercase tracking-wider text-cinnabar-text">
              Trọng Tâm Hào Động ({movingLineEntries.map((m) => `Hào ${m.lineNo}`).join(', ')})
            </div>
            {movingLineEntries.map((line) => (
              <div
                key={line.lineNo}
                className="rounded-xl border border-cinnabar/40 bg-cinnabar-soft p-3.5 text-sm"
              >
                <div className="font-cjk font-bold text-foreground">
                  Hào {line.lineNo}: {line.originalText}
                </div>
                <p className="mt-1 mb-0 text-foreground/90">{line.translationVi}</p>
                {line.modernAdvice && (
                  <p className="mt-1.5 mb-0 text-xs text-muted-foreground">
                    <strong className="text-foreground">Ứng xử: </strong>
                    {line.modernAdvice}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Changed Hexagram Summary */}
        {hasMoving && changedFull && state.changedInfo.no !== state.primaryInfo.no && (
          <div className="rounded-xl border border-border-gold/50 bg-card-soft/40 p-3.5 text-sm">
            <div className="text-[0.7rem] font-bold uppercase tracking-wider text-gold-soft">
              Xu Thế Biến Chuyển → Quẻ {state.changedInfo.no} · {state.changedInfo.name} (
              {changedFull.chineseName})
            </div>
            {changedFull.judgmentZh && (
              <p className="mt-1 mb-0 font-cjk text-sm text-foreground">{changedFull.judgmentZh}</p>
            )}
            <p className="mt-1 mb-0 text-xs leading-relaxed text-muted-foreground">
              {changedFull.judgment}
            </p>
          </div>
        )}

        {/* Collapsible All 6 Lines */}
        {primaryFull?.lines && primaryFull.lines.length > 0 && (
          <div className="border-t border-border pt-2.5">
            <button
              type="button"
              onClick={() => setShowAllLines((v) => !v)}
              className="flex w-full items-center justify-between py-1.5 text-left text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <span>Xem đầy đủ sáu hào ({state.primaryInfo.name})</span>
              <ChevronDown
                className={cn('size-4 transition-transform', showAllLines && 'rotate-180')}
              />
            </button>
            {showAllLines && (
              <div className="mt-2.5 space-y-2">
                {primaryFull.lines.map((l) => {
                  const isMov = state.movingLines.includes(l.lineNo);
                  return (
                    <div
                      key={l.lineNo}
                      className={cn(
                        'rounded-lg border p-2.5 text-xs leading-relaxed',
                        isMov
                          ? 'border-cinnabar/40 bg-cinnabar-soft'
                          : 'border-border bg-background/60',
                      )}
                    >
                      <div className="font-cjk font-semibold text-foreground">
                        Hào {l.lineNo} {isMov ? '(Động)' : ''}: {l.originalText}
                      </div>
                      <div className="mt-0.5 text-muted-foreground">{l.translationVi}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Collapsible Nạp Giáp Lục Hào Tables */}
        <div className="border-t border-border pt-2.5">
          <button
            type="button"
            onClick={() => setShowNajiaTable((v) => !v)}
            className="flex w-full items-center justify-between py-1.5 text-left text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <span>Bảng Nạp Giáp · Lục Thân · Lục Thú (Can ngày {state.dayStem})</span>
            <ChevronDown
              className={cn('size-4 transition-transform', showNajiaTable && 'rotate-180')}
            />
          </button>
          {showNajiaTable && (
            <div className="mt-3 space-y-3">
              <LucHaoCompactTable title="Lục hào Quẻ Chủ" details={state.primaryDetails} />
              {hasMoving && (
                <LucHaoCompactTable title="Lục hào Quẻ Biến" details={state.changedDetails} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(HexagramClassicalPanel);

