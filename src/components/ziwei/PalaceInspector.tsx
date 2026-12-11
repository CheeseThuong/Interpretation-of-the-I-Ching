import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';
import { getCloudAiRequestHeaders } from '@/lib/ai/clientCloudSettings';
import { extractPalaceSubgraph, type PalaceKey, type ZiWeiChart } from '@/lib/ziwei';
import type { RagCitation } from '@/types/rag';
import { cn } from '@/lib/utils';

interface PalaceInspectorProps {
  chart: ZiWeiChart;
  selectedPalaceKey: PalaceKey;
  onSelectPalace: (key: PalaceKey) => void;
}

type InspectorTab = 'palace' | 'patterns' | 'qwen';

export const PalaceInspector: React.FC<PalaceInspectorProps> = ({
  chart,
  selectedPalaceKey,
  onSelectPalace,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('palace');
  const [isStreaming, setIsStreaming] = useState(false);
  const [stageLabel, setStageLabel] = useState('');
  const [modelUsed, setModelUsed] = useState('');
  const [aiContent, setAiContent] = useState('');
  const [aiCitations, setAiCitations] = useState<RagCitation[]>([]);
  const [aiError, setAiError] = useState('');
  const [validationState, setValidationState] = useState<{
    done: boolean;
    valid: boolean;
    warnings: string[];
  } | null>(null);
  const [chatQuestion, setChatQuestion] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const subgraph = useMemo(
    () => extractPalaceSubgraph(chart, selectedPalaceKey),
    [chart, selectedPalaceKey],
  );

  const stopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setStageLabel('Đã dừng theo yêu cầu.');
  };

  const runQwenStream = async (
    mode: 'palace_deep' | 'quick_overview' | 'expert_chat',
    question?: string,
  ) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setActiveTab('qwen');
    setIsStreaming(true);
    setAiContent('');
    setAiCitations([]);
    setAiError('');
    setValidationState(null);
    setStageLabel('Đang kết nối Qwen AI...');

    try {
      const resp = await fetch('/api/ai/ziwei', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getCloudAiRequestHeaders() },
        signal: ctrl.signal,
        body: JSON.stringify({
          input: chart.input,
          mode,
          palaceKey: mode === 'quick_overview' ? undefined : selectedPalaceKey,
          question,
          enableThinking: false,
        }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.text().catch(() => '');
        setAiError(err || `Lỗi máy chủ HTTP ${resp.status}`);
        setIsStreaming(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data: ')) continue;
          try {
            const ev = JSON.parse(line.slice(6)) as {
              type: string;
              label?: string;
              model?: string;
              delta?: string;
              citations?: RagCitation[];
              valid?: boolean;
              warnings?: string[];
              message?: string;
            };
            if (ev.type === 'stage' && ev.label) setStageLabel(ev.label);
            if (ev.type === 'meta' && ev.model) setModelUsed(ev.model);
            if (ev.type === 'citations' && ev.citations) setAiCitations(ev.citations);
            if (ev.type === 'delta' && ev.delta) setAiContent((prev) => prev + ev.delta);
            if (ev.type === 'validated') {
              setValidationState({
                done: true,
                valid: Boolean(ev.valid),
                warnings: ev.warnings ?? [],
              });
            }
            if (ev.type === 'error' && ev.message) setAiError(ev.message);
            if (ev.type === 'done') setStageLabel('Hoàn thành');
          } catch {
            // ignore partial JSON
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setAiError(err instanceof Error ? err.message : 'Kết nối Qwen gián đoạn.');
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const target = subgraph.target;

  return (
    <aside className="oriental-card flex h-full flex-col overflow-hidden">
      {/* Inspector Tab Bar */}
      <div className="flex border-b border-border bg-card-soft/60 p-1.5">
        {(
          [
            { id: 'palace', label: `Cung ${target.palaceName}` },
            { id: 'patterns', label: `Cách Cục (${chart.patterns.length})` },
            { id: 'qwen', label: 'Qwen AI & Hỏi Đáp' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={cn(
              'flex-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors',
              activeTab === t.id
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {activeTab === 'palace' && (
          <>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                  Cung {target.palaceName} ({target.stem} {target.branch})
                </h3>
                <p className="m-0 text-xs text-muted-foreground">
                  Hành {target.element} · Đại Hạn {target.majorPeriodStartAge}–{target.majorPeriodEndAge} tuổi
                  {target.isThan ? ' · An Thân' : ''}
                  {target.isVoChinhDieu ? ' · Vô Chính Diệu' : ''}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => void runQwenStream('palace_deep')}
                className="shrink-0 bg-primary text-xs text-primary-foreground"
              >
                <Sparkles className="mr-1.5 size-3.5" />
                Luận Qwen
              </Button>
            </div>

            {/* Tam phương tứ chính quick navigation */}
            <div className="space-y-2 rounded-xl border border-border bg-card-soft/50 p-3 text-xs">
              <div className="font-semibold text-foreground">Quan hệ Tam Phương Tứ Chính & Bổ Sung</div>
              <div className="flex flex-wrap gap-1.5">
                {subgraph.trines.map((t) => (
                  <button
                    key={t.palaceKey}
                    type="button"
                    onClick={() => onSelectPalace(t.palaceKey)}
                    className="rounded-md border border-border-gold bg-card px-2 py-1 text-[0.72rem] font-medium hover:bg-accent"
                  >
                    Tam hợp: <strong>{t.palaceName}</strong> ({t.branch})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onSelectPalace(subgraph.opposite.palaceKey)}
                  className="rounded-md border border-cinnabar/40 bg-card px-2 py-1 text-[0.72rem] font-medium hover:bg-cinnabar-soft"
                >
                  Xung chiếu: <strong>{subgraph.opposite.palaceName}</strong> ({subgraph.opposite.branch})
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPalace(subgraph.sixHarmony.palaceKey)}
                  className="rounded-md border border-jade/40 bg-card px-2 py-1 text-[0.72rem] font-medium hover:bg-jade-soft"
                >
                  Nhị hợp: <strong>{subgraph.sixHarmony.palaceName}</strong> ({subgraph.sixHarmony.branch})
                </button>
              </div>
            </div>

            {/* Deterministic Claims & Evidence */}
            {subgraph.claims.map((claim) => (
              <div key={claim.claimId} className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">Luận điểm cấu trúc (Rule Engine)</span>
                  <Badge variant="outline">{claim.statusLabel}</Badge>
                </div>
                <p className="m-0 leading-relaxed text-foreground">{claim.statement}</p>

                {claim.supportingFacts.length > 0 && (
                  <div>
                    <div className="font-semibold text-jade">Yếu tố thuận lợi / hỗ trợ:</div>
                    <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-muted-foreground">
                      {claim.supportingFacts.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {claim.qualifyingFacts.length > 0 && (
                  <div>
                    <div className="font-semibold text-gold-soft">Điều kiện lưu ý:</div>
                    <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-muted-foreground">
                      {claim.qualifyingFacts.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {claim.conflictingFacts.length > 0 && (
                  <div>
                    <div className="font-semibold text-cinnabar-text">Yếu tố giới hạn / áp lực:</div>
                    <ul className="mt-1 mb-0 list-disc space-y-0.5 pl-4 text-muted-foreground">
                      {claim.conflictingFacts.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="border-t border-border pt-2 text-[0.68rem] text-muted-foreground">
                  Rule IDs: <code>{claim.ruleIds.join(', ')}</code>
                </div>
              </div>
            ))}

            {/* All Stars in Palace */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">
                Toàn bộ sao tại cung {target.palaceName} ({target.stars.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {target.stars.map((s) => (
                  <Badge
                    key={s.id}
                    variant={s.category === 'chinh_tinh' ? 'default' : 'outline'}
                    className="text-[0.7rem]"
                  >
                    {s.name}
                    {s.brightness ? ` (${s.brightness})` : ''}
                    {s.transformations.length > 0
                      ? ` · ${s.transformations.map((t) => t.type).join(', ')}`
                      : ''}
                  </Badge>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'patterns' && (
          <div className="space-y-3">
            {chart.patterns.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Chưa phát hiện cách cục kinh điển nào trong bộ rule hiện tại cho Tam phương Mệnh.
              </p>
            ) : (
              chart.patterns.map((pat) => (
                <div key={pat.patternId} className="space-y-2 rounded-xl border border-border bg-card p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-heading text-sm font-bold text-foreground">{pat.name}</div>
                    <Badge variant={pat.status === 'qualified' ? 'default' : 'outline'}>
                      {pat.statusLabel}
                    </Badge>
                  </div>
                  <p className="m-0 text-muted-foreground">{pat.summary}</p>
                  {pat.coreConditionsMet.length > 0 && (
                    <div className="text-[0.72rem] text-jade">
                      ✓ {pat.coreConditionsMet.join(' · ')}
                    </div>
                  )}
                  {pat.coreConditionsMissing.length > 0 && (
                    <div className="text-[0.72rem] text-muted-foreground">
                      ○ {pat.coreConditionsMissing.join(' · ')}
                    </div>
                  )}
                  {pat.limitingFactors.length > 0 && (
                    <div className="text-[0.72rem] text-cinnabar-text">
                      ▲ Giới hạn: {pat.limitingFactors.join(', ')}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'qwen' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  disabled={isStreaming}
                  onClick={() => void runQwenStream('palace_deep')}
                  className="text-xs"
                >
                  <Sparkles className="mr-1 size-3.5" />
                  Luận cung {target.palaceName}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isStreaming}
                  onClick={() => void runQwenStream('quick_overview')}
                  className="text-xs"
                >
                  Tổng quan lá số
                </Button>
              </div>
              {isStreaming && (
                <Button size="sm" variant="destructive" onClick={stopStream} className="text-xs">
                  <Square className="mr-1 size-3" />
                  Dừng
                </Button>
              )}
            </div>

            {/* Live Stage Status */}
            {(isStreaming || stageLabel) && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card-soft px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-2 text-foreground">
                  {isStreaming ? (
                    <Loader2 className="size-3.5 animate-spin text-jade" />
                  ) : (
                    <CheckCircle2 className="size-3.5 text-jade" />
                  )}
                  {stageLabel}
                </span>
                {modelUsed && <Badge variant="outline">{modelUsed}</Badge>}
              </div>
            )}

            {aiError && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="size-4" />
                  Không thể hoàn tất luận giải Qwen
                </div>
                <p className="mt-1 mb-0">{aiError}</p>
              </div>
            )}

            {/* Draft vs Validated indicator */}
            {aiContent && (
              <div className="space-y-2 rounded-xl border border-border bg-card p-3.5">
                <div className="flex items-center justify-between border-b border-border pb-2 text-[0.7rem]">
                  <span className="font-semibold text-muted-foreground uppercase">
                    {validationState?.done
                      ? validationState.valid
                        ? 'Đã kiểm tra căn cứ & nhất quán'
                        : 'Đã hoàn tất (có cảnh báo kiểm định)'
                      : 'Bản nháp đang stream từ Qwen...'}
                  </span>
                  <span className="text-muted-foreground">Scope: Cung {target.palaceName}</span>
                </div>
                {validationState?.warnings.map((w, i) => (
                  <div key={i} className="rounded bg-cinnabar-soft px-2 py-1 text-[0.72rem] text-cinnabar-text">
                    {w}
                  </div>
                ))}
                <div className="prose-sm text-xs leading-relaxed">
                  <MarkdownRenderer content={aiContent} />
                </div>
              </div>
            )}

            {/* Classical RAG Citations */}
            {aiCitations.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-border-gold bg-card-soft/50 p-3 text-xs">
                <div className="inline-flex items-center gap-1.5 font-semibold text-gold-soft">
                  <BookOpen className="size-3.5" />
                  Cổ thư tham chiếu RAG ({aiCitations.length})
                </div>
                {aiCitations.map((c) => (
                  <div key={c.id} className="rounded-lg border border-border bg-card p-2 text-[0.72rem]">
                    <div className="font-semibold text-foreground">
                      {c.source_book} · {c.chapter}
                    </div>
                    <p className="mt-0.5 mb-0 line-clamp-3 text-muted-foreground">
                      {c.content_vi || c.content_zh}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Interactive Expert Chat Box */}
            <div className="space-y-2 border-t border-border pt-3">
              <label htmlFor="zw-chat" className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <MessageSquare className="size-3.5 text-jade" />
                Hỏi đáp chuyên sâu về cung {target.palaceName} hoặc toàn lá số
              </label>
              <div className="flex gap-2">
                <Textarea
                  id="zw-chat"
                  rows={2}
                  placeholder={`VD: Giải thích tam hợp của cung ${target.palaceName} và điểm cần lưu tâm năm ${chart.annualLayer.targetYear}?`}
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  className="min-h-[60px] text-xs"
                />
                <Button
                  type="button"
                  disabled={isStreaming || !chatQuestion.trim()}
                  onClick={() => {
                    const q = chatQuestion.trim();
                    setChatQuestion('');
                    void runQwenStream('expert_chat', q);
                  }}
                  aria-label="Gửi câu hỏi tới Qwen AI"
                  className="h-auto shrink-0 px-3"
                >
                  <Send className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

