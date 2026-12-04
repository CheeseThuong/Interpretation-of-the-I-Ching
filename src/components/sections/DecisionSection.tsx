import React, { useState, useMemo } from 'react';
import type { RiskLevel, UrgencyLevel } from '../../types';
import { rankChoices } from '../../utils/decision';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';

const DEFAULT_CONTEXT =
  'Tôi đang phân vân vì cơ hội này có lợi lâu dài nhưng cần thời gian, tiền bạc và sự tập trung.';
const DEFAULT_CHOICES =
  'Chuẩn bị kỹ nền tảng và thử nghiệm từng bước nhỏ trước\nLàm ngay toàn bộ trong tuần này\nChờ thêm thông tin rõ ràng rồi mới quyết';

const DecisionSection: React.FC = () => {
  const [context, setContext] = useState(DEFAULT_CONTEXT);
  const [choicesRaw, setChoicesRaw] = useState(DEFAULT_CHOICES);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('medium');
  const [urgency, setUrgency] = useState<UrgencyLevel>('medium');

  const choices = useMemo(
    () =>
      choicesRaw
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean),
    [choicesRaw],
  );

  const results = useMemo(
    () => rankChoices(choices, context, riskLevel, urgency),
    [choices, context, riskLevel, urgency],
  );

  return (
    <section className="section dark-section section-anchor border-t border-border" id="decision">
      <div className="container">
        <div className="section-title reveal">
          <p className="eyebrow">Ma Trận Quyết Định Đa Tiêu Chí (MCDA)</p>
          <h2>Định lượng phương án khi đang phân vân</h2>
          <p>
            Thuật toán chấm điểm từng phương án trên 4 trục: Khả thi thực tế, Giá trị dài hạn (Lợi Trinh),
            Độ an toàn rủi ro và Khả năng đảo ngược khi biến động.
          </p>
        </div>

        <div className="two-column">
          {/* Form */}
          <Card className="reveal border border-border-gold bg-card text-card-foreground">
            <form id="decisionForm" onSubmit={(e) => e.preventDefault()}>
              <CardContent className="flex flex-col gap-5 pt-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="decisionContext" className="text-sm font-bold text-gold-soft">
                    Bối cảnh việc đang phân vân
                  </label>
                  <Textarea
                    id="decisionContext"
                    rows={4}
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="choices" className="text-sm font-bold text-gold-soft">
                    Các phương án (mỗi dòng một lựa chọn)
                  </label>
                  <Textarea
                    id="choices"
                    rows={5}
                    value={choicesRaw}
                    onChange={(e) => setChoicesRaw(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="riskLevel" className="text-sm font-bold text-gold-soft">
                      Khả năng chịu rủi ro
                    </label>
                    <Select
                      value={riskLevel}
                      onValueChange={(value) => setRiskLevel(value as RiskLevel)}
                    >
                      <SelectTrigger id="riskLevel" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Thấp (Ưu tiên an toàn)</SelectItem>
                        <SelectItem value="medium">Trung bình (Cân bằng)</SelectItem>
                        <SelectItem value="high">Cao (Chấp nhận mạo hiểm)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="urgency" className="text-sm font-bold text-gold-soft">
                      Độ gấp thời gian
                    </label>
                    <Select
                      value={urgency}
                      onValueChange={(value) => setUrgency(value as UrgencyLevel)}
                    >
                      <SelectTrigger id="urgency" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Thong thả</SelectItem>
                        <SelectItem value="medium">Vừa phải</SelectItem>
                        <SelectItem value="high">Cần quyết nhanh</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </form>
          </Card>

          {/* Result */}
          <Card className="reveal border border-border-gold bg-card text-card-foreground">
            <CardContent className="flex flex-col gap-5 pt-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Phương Án Ưu Tiên Nhất</p>
                  <h3 id="bestChoice" className="m-0 font-heading text-xl font-bold text-foreground md:text-2xl">
                    {results[0]?.choice ?? 'Nhập lựa chọn'}
                  </h3>
                </div>
                <span className="seal-stamp size-11 shrink-0 text-base">決</span>
              </div>

              <div className="flex flex-col gap-3.5" id="scoreList">
                {results.map((item, i) => (
                  <div
                    key={item.choice}
                    className="rounded-2xl border border-border bg-card-soft/55 p-4"
                  >
                    <div className="flex items-center justify-between gap-3 font-semibold text-foreground">
                      <span className="text-sm">
                        {i + 1}. {item.choice}
                      </span>
                      <span className="shrink-0 rounded-full border border-border-gold bg-background px-2.5 py-0.5 text-xs font-bold text-gold-soft">
                        {item.score} điểm
                      </span>
                    </div>
                    <Progress value={item.score} className="mt-2.5" />

                    {item.metrics && (
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[0.7rem] text-muted-foreground sm:grid-cols-4">
                        <span>Khả thi: <strong className="text-foreground">{item.metrics.feasibility}</strong></span>
                        <span>Dài hạn: <strong className="text-foreground">{item.metrics.longTermValue}</strong></span>
                        <span>An toàn: <strong className="text-foreground">{item.metrics.safety}</strong></span>
                        <span>Đường lui: <strong className="text-foreground">{item.metrics.reversibility}</strong></span>
                      </div>
                    )}
                    {item.rationale && (
                      <p className="mt-1.5 mb-0 text-xs text-muted-foreground italic">
                        {item.rationale}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default DecisionSection;
