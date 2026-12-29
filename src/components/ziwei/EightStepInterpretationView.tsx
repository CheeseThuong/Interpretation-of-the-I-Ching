import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  GitBranch,
  Layers,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  VERIFICATION_CHECKLIST,
  ZIWEI_PLAIN_LANGUAGE_GLOSSARY,
  buildAdjacentHourCharts,
  scoreChartAgainstVerification,
  validateEightStepOutput,
  type PalaceKey,
  type ZiWeiChart,
  type ZiWeiChartInput,
} from '@/lib/ziwei';
import { buildEightStepSynthesisContext } from '@/lib/ai/ziweiContextBuilder';
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { RoyalCornerFiligree } from '@/components/ui/RoyalWatermarks';
import { cn } from '@/lib/utils';

interface EightStepInterpretationViewProps {
  chart: ZiWeiChart;
  profileId?: string;
  onSwitchInput?: (nextInput: ZiWeiChartInput) => void;
  onJumpToPalace?: (key: PalaceKey) => void;
}

type ReadingDepthMode = 'plain' | 'academic';

const STEP_NAV = [
  { id: 0, short: 'B0 · Giờ sinh', title: 'Bước 0 · Kiểm tra ranh giới giờ sinh' },
  { id: 1, short: 'B1 · Khung nền', title: 'Bước 1 · Khung nền Mệnh – Cục – Thân – Tuần Triệt' },
  { id: 2, short: 'B2 · 12 Cung & Cách cục', title: 'Bước 2 · Cấu trúc 12 Cung, Tam Phương & Cách Cục' },
  { id: 3, short: 'B3 · 9 Lĩnh vực', title: 'Bước 3 · 9 Cụm Cung Lĩnh vực Đời sống' },
  { id: 4, short: 'B4 · Tứ Hóa 3 tầng', title: 'Bước 4 · Sinh Niên · Phi Hóa · Tự Hóa' },
  { id: 5, short: 'B5 · Vận hạn Hội tụ', title: 'Bước 5 · Vận hạn 3 tầng & Điểm Hội tụ' },
  { id: 6, short: 'B6 · Nghiệm lý', title: 'Bước 6 · Nghiệm lý Quá khứ & Hiệu chỉnh Giờ sinh' },
  { id: 7, short: 'B7 · Tổng hợp', title: 'Bước 7 · Tổng hợp Chiến lược & Từ điển Dễ hiểu' },
] as const;

export const EightStepInterpretationView: React.FC<EightStepInterpretationViewProps> = ({
  chart,
  profileId,
  onSwitchInput,
  onJumpToPalace,
}) => {
  const es = chart.eightStepData;
  const [depthMode, setDepthMode] = useState<ReadingDepthMode>('plain');
  const [activeStep, setActiveStep] = useState<number>(es?.step0Borderline.isBorderlineHour ? 0 : 1);
  const [selectedPalaceKey, setSelectedPalaceKey] = useState<PalaceKey>('menh');
  const [selectedDomainId, setSelectedDomainId] = useState<string>(
    es?.step3LifeDomains[0]?.domainId ?? 'career',
  );
  const [showPhiHoaTable, setShowPhiHoaTable] = useState<boolean>(false);
  const [checkedVerifyIds, setCheckedVerifyIds] = useState<string[]>([]);
  const [showGlossary, setShowGlossary] = useState<boolean>(false);

  const adjacentOptions = useMemo(() => {
    if (activeStep !== 6 && !es?.step0Borderline.isBorderlineHour) return [];
    try {
      return buildAdjacentHourCharts(chart.input);
    } catch {
      return [];
    }
  }, [activeStep, chart.input, es?.step0Borderline.isBorderlineHour]);

  const verificationScores = useMemo(() => {
    return adjacentOptions.map((opt) => ({
      option: opt,
      result: scoreChartAgainstVerification(opt.chart, checkedVerifyIds),
    }));
  }, [adjacentOptions, checkedVerifyIds]);

  const bestCandidateSlot = useMemo(() => {
    if (checkedVerifyIds.length === 0 || verificationScores.length === 0) return null;
    const sorted = [...verificationScores].sort((a, b) => b.result.scorePct - a.result.scorePct);
    if (sorted[0].result.scorePct === 0) return null;
    return sorted[0].option.slot;
  }, [checkedVerifyIds.length, verificationScores]);

  if (!es) {
    return (
      <div className="oriental-card p-6 text-center text-sm text-muted-foreground">
        Chưa có dữ liệu tiền xử lý 8 bước cho lá số hiện tại. Vui lòng lập lại lá số để đồng bộ.
      </div>
    );
  }

  const selectedPalaceStruct =
    es.step2PalaceStructures.find((p) => p.palaceKey === selectedPalaceKey) ??
    es.step2PalaceStructures[0];
  const selectedDomain =
    es.step3LifeDomains.find((d) => d.domainId === selectedDomainId) ?? es.step3LifeDomains[0];

  const toggleVerifyId = (id: string) => {
    setCheckedVerifyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="oriental-card relative overflow-hidden space-y-4 p-4 sm:p-5">
        <RoyalCornerFiligree position="top-right" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-primary uppercase">
              <Compass className="size-3.5" />
              Quy trình Luận giải Nam Phái Chuẩn 8 Bước
            </div>
            <h2 className="m-0 font-serif text-lg font-bold text-foreground sm:text-xl">
              Giải Mã Lá Số Từng Bước — {chart.input.fullName || 'Mệnh Chủ'}
            </h2>
            <p className="m-0 text-xs text-muted-foreground">
              Toàn bộ dữ kiện Bước 0 → Bước 5 được tính sẵn từ bảng an sao xác định; mỗi nhận định đều gắn chỉ dấu, bối cảnh và lời khuyên cụ thể.
            </p>
          </div>

          {/* Reading Mode Toggle: Plain (Default) vs Academic */}
          <div
            role="group"
            aria-label="Chọn chế độ trình bày luận giải"
            className="inline-flex rounded-xl border border-border bg-card-soft p-1"
          >
            <button
              type="button"
              onClick={() => setDepthMode('plain')}
              className={cn(
                'min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                depthMode === 'plain'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Tổng quan dễ hiểu
            </button>
            <button
              type="button"
              onClick={() => setDepthMode('academic')}
              className={cn(
                'min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                depthMode === 'academic'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Chuyên sâu học thuật
            </button>
          </div>
        </div>

        {/* Step 0 Borderline Alert Banner (Always visible if borderline hour) */}
        {es.step0Borderline.isBorderlineHour && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-gold bg-accent/65 px-3.5 py-2.5 text-xs">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <strong className="text-foreground">Lưu ý giờ sinh giáp ranh ({es.step0Borderline.birthClockLabel}):</strong>{' '}
                <span className="text-muted-foreground">{es.step0Borderline.reason}</span>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveStep(6)}
              className="min-h-[44px] shrink-0 border-gold text-xs font-semibold"
            >
              Đối chiếu 3 giờ sinh (Bước 6)
              <ArrowRight className="ml-1 size-3.5" />
            </Button>
          </div>
        )}

        {/* Horizontal Step Selector */}
        <div className="flex flex-wrap gap-1.5">
          {STEP_NAV.map((step) => {
            const active = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={cn(
                  'min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                    : 'border-border bg-card-soft/60 text-muted-foreground hover:border-gold hover:text-foreground',
                )}
              >
                {step.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 0: Borderline Hour Verification */}
      {activeStep === 0 && (
        <section className="oriental-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
              <Clock className="size-4 text-primary" />
              Bước 0 · Kiểm tra Khung Đầu vào & Ranh giới Giờ sinh
            </h3>
            <Badge variant={es.step0Borderline.isBorderlineHour ? 'default' : 'outline'}>
              {es.step0Borderline.isBorderlineHour ? 'Giờ giáp ranh — Nên đối chiếu' : 'Giờ sinh rõ ràng'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 text-xs">
              <div className="text-[11px] text-muted-foreground">Giờ nhập & Canh giờ</div>
              <div className="mt-1 font-serif text-base font-bold text-foreground">
                {es.step0Borderline.birthClockLabel} · Giờ {es.step0Borderline.currentHourBranch}
              </div>
              <div className="mt-1 text-muted-foreground">
                Khoảng cách đến mốc đổi canh gần nhất: <strong>{es.step0Borderline.minutesToBoundary} phút</strong>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 text-xs">
              <div className="text-[11px] text-muted-foreground">Lịch quy đổi chuẩn</div>
              <div className="mt-1 font-semibold text-foreground">
                DL: {chart.solarDate.day}/{chart.solarDate.month}/{chart.solarDate.year}
              </div>
              <div className="mt-0.5 text-muted-foreground">
                ÂL: {chart.lunarDate.day}/{chart.lunarDate.month}
                {chart.lunarDate.isLeap ? ' (Nhuận)' : ''}/{chart.lunarDate.year}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 text-xs">
              <div className="text-[11px] text-muted-foreground">Trường phái & Quy chuẩn</div>
              <div className="mt-1 font-semibold text-foreground">{chart.ruleProfile.name}</div>
              <div className="mt-0.5 text-muted-foreground">
                Tứ Trụ: {chart.pillars.year.label} · {chart.pillars.month.label}
              </div>
            </div>
          </div>

          <p className="m-0 rounded-xl border border-border-gold bg-accent/40 p-3.5 text-xs leading-relaxed text-foreground">
            {es.step0Borderline.reason}
          </p>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setActiveStep(1)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
              Tiếp sang Bước 1 · Khung nền Lá số
              <ArrowRight className="ml-1.5 size-3.5" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setActiveStep(6)} className="min-h-[44px] text-xs">
              Mở Bước 6 · Nghiệm lý so sánh 3 giờ sinh
            </Button>
          </div>
        </section>
      )}

      {/* STEP 1: Foundation Frame */}
      {activeStep === 1 && (
        <section className="oriental-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
              <ShieldCheck className="size-4 text-primary" />
              Bước 1 · Khung Nền Lá Số (Bản Mệnh · Cục · Thân · Tuần Triệt)
            </h3>
            <Badge variant="outline">{es.step1Foundation.amDuongLy}</Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-primary">1. Âm Dương & Chiều Đại Hạn</div>
              <div className="font-serif text-sm font-bold text-foreground">
                {es.step1Foundation.amDuongLy}
              </div>
              <div className="text-[11px] text-muted-foreground">{es.step1Foundation.majorDirection}</div>
              <p className="m-0 leading-relaxed text-foreground">{es.step1Foundation.amDuongNote}</p>
            </div>

            <div className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-primary">2. Tương quan Cục – Bản Mệnh</div>
              <div className="font-serif text-sm font-bold text-foreground">
                {es.step1Foundation.cucMenhRelation.type}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {chart.banMenh.name} · {chart.cuc.name}
              </div>
              <p className="m-0 leading-relaxed text-foreground">
                {es.step1Foundation.cucMenhRelation.summary}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-primary">3. Nạp Âm vs Chi Cung Mệnh</div>
              <div className="font-serif text-sm font-bold text-foreground">
                {es.step1Foundation.napAmVsMenhBranch.relationLabel}
              </div>
              <div className="text-[11px] text-muted-foreground">
                Hành Mệnh {es.step1Foundation.napAmVsMenhBranch.napAmElement} · Hành cung Mệnh{' '}
                {es.step1Foundation.napAmVsMenhBranch.menhBranchElement}
              </div>
              <p className="m-0 leading-relaxed text-foreground">
                {es.step1Foundation.napAmVsMenhBranch.summary}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-primary">4. Mệnh Chủ & Thân Chủ</div>
              <div className="space-y-1">
                <div>
                  <strong>Mệnh Chủ {es.step1Foundation.menhChuDetail.starName}</strong> ({es.step1Foundation.menhChuDetail.palaceName} · {es.step1Foundation.menhChuDetail.branch}):{' '}
                  <span className="text-muted-foreground">{es.step1Foundation.menhChuDetail.statusSummary}</span>
                </div>
                <div>
                  <strong>Thân Chủ {es.step1Foundation.thanChuDetail.starName}</strong> ({es.step1Foundation.thanChuDetail.palaceName} · {es.step1Foundation.thanChuDetail.branch}):{' '}
                  <span className="text-muted-foreground">{es.step1Foundation.thanChuDetail.statusSummary}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-primary">5. Vị trí Cung Thân (Hậu vận)</div>
              <div className="font-serif text-sm font-bold text-foreground">
                Thân cư {es.step1Foundation.thanPalace.palaceName} ({es.step1Foundation.thanPalace.branch})
              </div>
              <p className="m-0 leading-relaxed text-foreground">
                {es.step1Foundation.thanPalace.meaningSummary}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-primary">6. Tuần Trung & Triệt Lộ</div>
              <div className="text-foreground">
                <div><strong>{es.step1Foundation.tuanTrietSummary.tuanLabel}</strong></div>
                <div><strong>{es.step1Foundation.tuanTrietSummary.trietLabel}</strong></div>
              </div>
              <p className="m-0 leading-relaxed text-muted-foreground">
                {es.step1Foundation.tuanTrietSummary.note}
              </p>
            </div>
          </div>

          <Button size="sm" onClick={() => setActiveStep(2)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
            Tiếp sang Bước 2 · 12 Cung & Cách Cục
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </section>
      )}

      {/* STEP 2: 12 Palace Structures + Classical Patterns */}
      {activeStep === 2 && (
        <section className="space-y-4">
          <div className="oriental-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
                <Layers className="size-4 text-primary" />
                Bước 2A · Soi Cấu trúc Tam Phương · Nhị Hợp · Giáp Cung
              </h3>
              {onJumpToPalace && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onJumpToPalace(selectedPalaceStruct.palaceKey)}
                  className="min-h-[44px] text-xs"
                >
                  Mở trên Lá Số 12 Cung
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {es.step2PalaceStructures.map((ps) => (
                <button
                  key={ps.palaceKey}
                  type="button"
                  onClick={() => setSelectedPalaceKey(ps.palaceKey)}
                  className={cn(
                    'min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    ps.palaceKey === selectedPalaceStruct.palaceKey
                      ? 'border-primary bg-primary text-primary-foreground font-semibold'
                      : 'border-border bg-card-soft/50 text-foreground hover:border-gold',
                  )}
                >
                  {ps.palaceName} ({ps.branch})
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-border-gold bg-card-soft/45 p-4 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-serif text-base font-bold text-foreground">
                  Cung {selectedPalaceStruct.palaceName} · {selectedPalaceStruct.stem}{' '}
                  {selectedPalaceStruct.branch} (Hành {selectedPalaceStruct.element})
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedPalaceStruct.isVoChinhDieu && <Badge variant="secondary">Vô Chính Diệu</Badge>}
                  {selectedPalaceStruct.hasTuan && <Badge variant="outline">Tuần Trung</Badge>}
                  {selectedPalaceStruct.hasTriet && <Badge variant="outline">Triệt Lộ</Badge>}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <div>
                    <strong className="text-primary">Chính tinh tọa thủ:</strong>{' '}
                    {selectedPalaceStruct.majorStars.length > 0
                      ? selectedPalaceStruct.majorStars.join(', ')
                      : 'Vô Chính Diệu (mượn trục đối cung tham chiếu)'}
                  </div>
                  {selectedPalaceStruct.tuHoaTags.length > 0 && (
                    <div>
                      <strong className="text-primary">Tứ Hóa tại cung:</strong>{' '}
                      {selectedPalaceStruct.tuHoaTags.join(' · ')}
                    </div>
                  )}
                  {depthMode === 'academic' && (
                    <div>
                      <strong className="text-foreground">Phụ tinh nổi bật:</strong>{' '}
                      <span className="text-muted-foreground">
                        {selectedPalaceStruct.secondaryStars.slice(0, 14).join(', ') || '—'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div>
                    <strong>Tam Hợp hội chiếu:</strong> {selectedPalaceStruct.tamHopPalaces.join(' · ')}
                  </div>
                  <div>
                    <strong>Xung Chiếu (Đối cung):</strong> {selectedPalaceStruct.xungChieuPalace}
                  </div>
                  <div>
                    <strong>Nhị Hợp:</strong> {selectedPalaceStruct.nhiHopPalace}
                  </div>
                  <div>
                    <strong>Giáp Cung (2 bên kề):</strong> {selectedPalaceStruct.giapCungPalaces.join(' & ')}
                  </div>
                </div>
              </div>

              {selectedPalaceStruct.giapCungNotes.length > 0 && (
                <div className="rounded-lg border border-border bg-card p-2.5">
                  <strong className="text-primary">Tác động Giáp Cung đáng chú ý:</strong>{' '}
                  {selectedPalaceStruct.giapCungNotes.join(' · ')}
                </div>
              )}

              {selectedPalaceStruct.isVoChinhDieu && selectedPalaceStruct.vcdEvaluation && (
                <div className="rounded-lg border border-border-gold bg-accent/45 p-3 space-y-1.5">
                  <div className="font-semibold text-foreground">
                    Kiểm định 3 điều kiện Vô Chính Diệu:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">
                      Tuần/Triệt trấn thủ: {selectedPalaceStruct.vcdEvaluation.hasTuanTrietGuard ? 'Có' : 'Không'}
                    </Badge>
                    <Badge variant="outline">
                      Nhật Nguyệt tịnh minh: {selectedPalaceStruct.vcdEvaluation.hasNhatNguyetBright ? 'Có' : 'Không'}
                    </Badge>
                    <Badge variant="outline">
                      Sát tinh độc thủ: {selectedPalaceStruct.vcdEvaluation.hasSoloMalefic ? 'Có' : 'Không'}
                    </Badge>
                  </div>
                  <p className="m-0 text-foreground">{selectedPalaceStruct.vcdEvaluation.verdict}</p>
                </div>
              )}
            </div>
          </div>

          <div className="oriental-card space-y-3 p-5">
            <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
              <Award className="size-4 text-primary" aria-hidden="true" />
              Bước 2B · Cách Cục Kinh Điển & Kiểm Tra Điều Kiện Phá Cách
            </h3>

            {es.step2ClassicalPatterns.length === 0 ? (
              <p className="m-0 text-xs text-muted-foreground">
                Lá số vận hành theo thế phối hợp đa cung linh hoạt thay vì một cách cục cố định đơn lẻ — cần đọc trọng tâm qua 9 lĩnh vực ở Bước 3 và mạng lưới Tứ Hóa ở Bước 4.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {es.step2ClassicalPatterns.map((pat) => (
                  <div
                    key={pat.patternId}
                    className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="font-serif text-sm text-foreground">{pat.name}</strong>
                      <Badge variant={pat.isBroken ? 'secondary' : 'default'}>
                        {pat.isBroken ? 'Bán cách / Cần hóa giải' : pat.statusLabel}
                      </Badge>
                    </div>
                    <p className="m-0 leading-relaxed text-foreground">{pat.summary}</p>
                    {pat.isBroken && pat.breakReasons.length > 0 && (
                      <div className="rounded-lg border border-border-gold bg-accent/40 p-2 text-[11px] text-foreground">
                        <strong>Điểm cần lưu ý (tác nhân cản trở):</strong> {pat.breakReasons.join('; ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <Button size="sm" onClick={() => setActiveStep(3)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
              Tiếp sang Bước 3 · 9 Lĩnh vực Đời sống
              <ArrowRight className="ml-1.5 size-3.5" />
            </Button>
          </div>
        </section>
      )}

      {/* STEP 3: 9 Life Domain Clusters with 4-Part Structure */}
      {activeStep === 3 && (
        <section className="oriental-card space-y-4 p-5">
          <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
            <Target className="size-4 text-primary" />
            Bước 3 · Luận 9 Lĩnh Vực Đời Sống (Đối Chiếu Cụm Cung)
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {es.step3LifeDomains.map((d) => (
              <button
                key={d.domainId}
                type="button"
                onClick={() => setSelectedDomainId(d.domainId)}
                className={cn(
                  'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  d.domainId === selectedDomain.domainId
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card-soft/60 text-foreground hover:border-gold',
                )}
              >
                {d.title}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-border-gold bg-card-soft/45 p-4 space-y-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="m-0 font-serif text-base font-bold text-foreground">
                  {selectedDomain.title}
                </h4>
                <Badge variant="outline">Trọng tâm: Cung {selectedDomain.primaryPalaceName}</Badge>
              </div>
              <p className="m-0 text-xs leading-relaxed text-foreground">
                {depthMode === 'plain' ? selectedDomain.plainSummary : selectedDomain.academicSummary}
              </p>
            </div>

            {/* Satellite Palaces */}
            <div className="flex flex-wrap gap-2">
              {selectedDomain.satellitePalaces.map((sat) => (
                <div
                  key={sat.key}
                  className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px]"
                >
                  <strong className="text-primary">{sat.name}:</strong>{' '}
                  <span className="text-muted-foreground">{sat.highlight}</span>
                </div>
              ))}
            </div>

            {/* Strict 4-Part Formula Card */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-primary">1. Chỉ dấu trên lá số</div>
                <ul className="m-0 list-disc space-y-1 pl-4 text-foreground">
                  {selectedDomain.fourPart.signals.map((sig, i) => (
                    <li key={i}>{sig}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-border bg-card p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-primary">2. Xu hướng thực tế</div>
                <p className="m-0 leading-relaxed text-foreground">
                  {selectedDomain.fourPart.practicalTendency}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-primary">3. Điều kiện & Bối cảnh kích hoạt</div>
                <p className="m-0 leading-relaxed text-foreground">
                  {selectedDomain.fourPart.contextCondition}
                </p>
              </div>
              <div className="rounded-xl border border-border-gold bg-accent/45 p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-primary">4. Lời khuyên hành động cụ thể</div>
                <p className="m-0 leading-relaxed font-medium text-foreground">
                  {selectedDomain.fourPart.actionAdvice}
                </p>
              </div>
            </div>
          </div>

          <Button size="sm" onClick={() => setActiveStep(4)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
            Tiếp sang Bước 4 · Mạng lưới Tứ Hóa 3 tầng
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </section>
      )}

      {/* STEP 4: 3-Layer Tứ Hóa Network */}
      {activeStep === 4 && (
        <section className="oriental-card space-y-4 p-5">
          <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
            <GitBranch className="size-4 text-primary" />
            Bước 4 · Mạng Lưới Tứ Hóa 3 Tầng (Sinh Niên · Phi Hóa · Tự Hóa)
          </h3>

          {/* Layer 1: Birth Year Tứ Hóa */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {es.step4TuHoaNetwork.birthYearTuHoa.map((item) => (
              <div
                key={item.type}
                className="rounded-xl border border-border bg-card-soft/55 p-3.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-serif text-sm text-primary">{item.type}</strong>
                  <Badge variant="outline">
                    {item.starName} · Cung {item.palaceName}
                  </Badge>
                </div>
                <p className="m-0 leading-relaxed text-foreground">{item.plainMeaning}</p>
              </div>
            ))}
          </div>

          {/* Layer 3: Self Transformations */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-foreground">
              Điểm Tự Hóa nổi bật (Năng lượng tự điều chỉnh / ly tâm trên trục cung):
            </div>
            {es.step4TuHoaNetwork.selfTransformations.length === 0 ? (
              <p className="m-0 text-xs text-muted-foreground">
                Không có điểm Tự Hóa đột biến nổi bật — dòng khí Tứ Hóa luân chuyển đều qua các cung.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {es.step4TuHoaNetwork.selfTransformations.slice(0, 8).map((st, idx) => (
                  <div
                    key={`${st.palaceKey}-${st.type}-${idx}`}
                    className="rounded-lg border border-border-gold bg-accent/35 px-3 py-2 text-xs"
                  >
                    <div className="font-semibold text-foreground">
                      {st.palaceName} ({st.stem}) · {st.type} tại {st.starName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{st.note}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Layer 2: 12-Palace Phi Hóa Matrix (auto-open in academic mode, expandable in plain mode) */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowPhiHoaTable((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-gold"
            >
              {depthMode === 'academic' || showPhiHoaTable ? (
                <ChevronUp className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
              Bảng Phi Hóa Tứ Hóa từ Can 12 Cung
            </button>

            {(depthMode === 'academic' || showPhiHoaTable) && (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-card-soft text-[11px] text-muted-foreground">
                      <th className="px-3 py-2">Cung phát (Can)</th>
                      <th className="px-3 py-2">Phi Hóa Lộc</th>
                      <th className="px-3 py-2">Phi Hóa Quyền</th>
                      <th className="px-3 py-2">Phi Hóa Khoa</th>
                      <th className="px-3 py-2">Phi Hóa Kỵ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {es.step4TuHoaNetwork.palacePhiHoaMatrix.map((row) => (
                      <tr key={row.sourcePalaceKey} className="border-b border-border/60 last:border-b-0">
                        <td className="px-3 py-2 font-semibold text-foreground">
                          {row.sourcePalaceName} ({row.sourceStem})
                        </td>
                        {row.flights.map((fl) => (
                          <td key={fl.type} className="px-3 py-2 text-muted-foreground">
                            <span className="font-medium text-foreground">{fl.targetPalaceName}</span>{' '}
                            <span className="text-[11px]">({fl.starName})</span>
                            {fl.isSelfTransform && (
                              <span className="ml-1 rounded bg-accent px-1 text-[10px] font-semibold text-primary">
                                Tự hóa
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <Button size="sm" onClick={() => setActiveStep(5)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
            Tiếp sang Bước 5 · Vận hạn 3 tầng & Điểm Hội tụ
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </section>
      )}

      {/* STEP 5: 3-Layer Temporal Stack + Multi-layer Resonance */}
      {activeStep === 5 && (
        <section className="oriental-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
              <CalendarClock className="size-4 text-primary" aria-hidden="true" />
              Bước 5 · Vận Hạn 3 Tầng Năm {es.step5TemporalStack.targetYear} ({es.step5TemporalStack.lunarAge} tuổi âm)
            </h3>
            <Badge variant="outline">
              Lưu Niên {es.step5TemporalStack.annualOverlay.yearPillarLabel}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 text-xs space-y-1">
              <div className="text-[11px] font-semibold text-primary">Tầng 1 · Đại Hạn 10 năm</div>
              <div className="font-serif text-sm font-bold text-foreground">
                {es.step5TemporalStack.activeMajorPeriod
                  ? `Cung ${es.step5TemporalStack.activeMajorPeriod.palaceName} (${es.step5TemporalStack.activeMajorPeriod.startAge}–${es.step5TemporalStack.activeMajorPeriod.endAge} tuổi)`
                  : 'Chưa vào Đại Hạn'}
              </div>
              <div className="text-muted-foreground">Đóng vai trò &ldquo;Cảnh&rdquo; — bối cảnh chính của chặng 10 năm.</div>
            </div>
            <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 text-xs space-y-1">
              <div className="text-[11px] font-semibold text-primary">Tầng 2 · Lưu Niên & Tiểu Hạn</div>
              <div className="font-serif text-sm font-bold text-foreground">
                Lưu Thái Tuế: {es.step5TemporalStack.annualOverlay.luuThaiTuePalace}
              </div>
              <div className="text-muted-foreground">
                Tiểu Hạn: <strong>{es.step5TemporalStack.tieuHanPalaceName}</strong>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card-soft/60 p-3.5 text-xs space-y-1">
              <div className="text-[11px] font-semibold text-primary">Bộ 8 Sao Lưu Niên</div>
              <div className="space-y-0.5 text-[11px] text-foreground">
                <div>Lộc Tồn: <strong>{es.step5TemporalStack.annualOverlay.luuLocTonPalace}</strong> · Thiên Mã: <strong>{es.step5TemporalStack.annualOverlay.luuThienMaPalace}</strong></div>
                <div>Kình – Đà: {es.step5TemporalStack.annualOverlay.luuKinhDuongPalace} / {es.step5TemporalStack.annualOverlay.luuDaLaPalace}</div>
                <div>Khốc – Hư: {es.step5TemporalStack.annualOverlay.luuKhocHuPalaces.join(' / ')}</div>
                <div>Tang – Hổ: {es.step5TemporalStack.annualOverlay.luuTangHoPalaces.join(' / ')}</div>
              </div>
            </div>
          </div>

          {/* Multi-layer Resonance Triggers */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-foreground">
              Điểm Hội Tụ Đa Tầng (Chỉ ghi nhận khi ≥ 2 tầng vận hạn cùng kích hoạt):
            </div>
            {es.step5TemporalStack.resonanceTriggers.length === 0 ? (
              <div className="rounded-xl border border-border bg-card-soft/50 p-3.5 text-xs text-muted-foreground">
                Năm {es.step5TemporalStack.targetYear} chưa xuất hiện xung kích đa tầng đột ngột — phù hợp đi nhịp ổn định, tích lũy chuyên môn và hoàn thiện mục tiêu đang dở.
              </div>
            ) : (
              <div className="space-y-2.5">
                {es.step5TemporalStack.resonanceTriggers.map((trig) => (
                  <div
                    key={trig.id}
                    className="rounded-xl border border-border-gold bg-accent/45 p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="font-serif text-sm text-foreground">{trig.title}</strong>
                      <Badge variant="outline">
                        {trig.nature} · {trig.layerCount} tầng
                      </Badge>
                    </div>
                    <p className="m-0 text-foreground">{trig.detail}</p>
                    <p className="m-0 font-medium text-primary">Khuyến nghị: {trig.advice}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 12 Lunar Months */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-foreground">
              Lưu Nguyệt 12 Tháng Âm Lịch năm {es.step5TemporalStack.targetYear}:
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
              {es.step5TemporalStack.monthlyHighlights.map((m) => (
                <div
                  key={m.month}
                  className="rounded-lg border border-border bg-card-soft/50 px-2.5 py-2 text-[11px]"
                >
                  <div className="font-semibold text-primary">Tháng {m.month} ÂL</div>
                  <div className="truncate text-foreground">{m.palaceName} ({m.branch})</div>
                </div>
              ))}
            </div>
          </div>

          <Button size="sm" onClick={() => setActiveStep(6)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
            Tiếp sang Bước 6 · Nghiệm lý Quá khứ & Hiệu chỉnh Giờ sinh
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </section>
      )}

      {/* STEP 6: Interactive Past-Event Verification & Hour Calibration */}
      {activeStep === 6 && (
        <section className="oriental-card space-y-4 p-5">
          <div className="space-y-1">
            <h3 className="m-0 flex items-center gap-2 font-serif text-base font-bold text-foreground">
              <CheckCircle2 className="size-4 text-primary" />
              Bước 6 · Nghiệm Lý Quá Khứ & Hiệu Chỉnh Giờ Sinh
            </h3>
            <p className="m-0 text-xs text-muted-foreground">
              Đánh dấu các đặc điểm thực tế đúng với cuộc đời bạn — hệ thống sẽ tự chấm mức độ ăn khớp trên cả 3 canh giờ liền kề (Giờ trước −2h, Giờ hiện tại, Giờ sau +2h).
            </p>
          </div>

          <div className="space-y-2">
            {VERIFICATION_CHECKLIST.map((item) => {
              const checked = checkedVerifyIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={cn(
                    'flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors',
                    checked
                      ? 'border-gold bg-accent/55 font-medium text-foreground'
                      : 'border-border bg-card-soft/45 text-foreground hover:border-gold',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleVerifyId(item.id)}
                    className="mt-0.5 size-4 accent-[var(--primary)]"
                  />
                  <span>
                    <span className="mr-1.5 rounded bg-card px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      {item.category}
                    </span>
                    {item.label}
                  </span>
                </label>
              );
            })}
          </div>

          {(() => {
            const currentScore = verificationScores.find((v) => v.option.slot === 'current')?.result.scorePct ?? 100;
            if (checkedVerifyIds.length >= 2 && currentScore < 60) {
              return (
                <div className="flex items-start gap-2 rounded-xl border border-cinnabar/45 bg-cinnabar-soft p-3 text-xs text-cinnabar-text">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div>
                    <strong>Gợi ý khảo lại giờ sinh:</strong> Giờ hiện tại mới khớp {currentScore}% với các dấu mốc bạn chọn. Hãy so sánh trực tiếp <strong>Giờ liền trước (−2h)</strong> và <strong>Giờ liền sau (+2h)</strong> bên dưới trước khi đọc vận hạn tương lai.
                  </div>
                </div>
              );
            }
            return null;
          })()}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {verificationScores.map(({ option, result }) => {
              const menh = option.chart.palaces.find((p) => p.isMenh);
              const menhMajors =
                menh?.stars
                  .filter((s) => s.category === 'chinh_tinh')
                  .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`)
                  .join(', ') || 'Vô Chính Diệu';
              const isBest = bestCandidateSlot === option.slot;
              const isCurrent = option.slot === 'current';

              return (
                <div
                  key={option.slot}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-4 text-xs space-y-3',
                    isBest
                      ? 'border-primary bg-accent/55 shadow-xs'
                      : isCurrent
                        ? 'border-gold bg-card-soft/60'
                        : 'border-border bg-card-soft/40',
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-serif text-sm font-bold text-foreground">
                        {option.label}
                      </div>
                      {checkedVerifyIds.length > 0 && (
                        <Badge variant={isBest ? 'default' : 'outline'}>
                          Khớp {result.scorePct}%
                        </Badge>
                      )}
                    </div>
                    <div className="space-y-0.5 text-[11px] text-muted-foreground">
                      <div>
                        Cung Mệnh: <strong className="text-foreground">{menh?.branch}</strong> ·{' '}
                        <strong className="text-foreground">{menhMajors}</strong>
                      </div>
                      <div>
                        Thân cư: <strong className="text-foreground">{option.chart.thanCuPalaceName}</strong> ·{' '}
                        {option.chart.cuc.name}
                      </div>
                    </div>
                    {result.details.length > 0 && (
                      <ul className="m-0 space-y-1 pl-0 text-[11px] text-foreground">
                        {result.details.map((d, i) => (
                          <li key={i} className="list-none">
                            {d}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {onSwitchInput && !isCurrent && (
                    <Button
                      size="sm"
                      variant={isBest ? 'default' : 'outline'}
                      onClick={() => onSwitchInput(option.input)}
                      className={cn(
                        'min-h-[44px] w-full text-xs',
                        isBest && 'bg-primary text-primary-foreground',
                      )}
                    >
                      Chuyển sang giờ sinh này
                    </Button>
                  )}
                  {isCurrent && (
                    <div className="rounded-lg border border-border bg-card px-2.5 py-2 text-center text-[11px] font-semibold text-primary">
                      Đang xem trên lá số hiện tại
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Button size="sm" onClick={() => setActiveStep(7)} className="min-h-[44px] bg-primary text-xs text-primary-foreground">
            Tiếp sang Bước 7 · Tổng hợp Chiến lược & Từ điển
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </section>
      )}

      {/* STEP 7: Strategic Synthesis & Plain-Language Glossary */}
      {activeStep === 7 && (
        <section className="space-y-4">
          <ModuleAiAdvisor
            mode="chart_overview"
            scopeId={chart.chartId}
            subKey="eight_step_synthesis_v1"
            title={`Tổng Hợp Luận Giải Chuẩn 8 Bước — ${chart.input.fullName || 'Mệnh Chủ'}`}
            subtitle="Tổng hợp xuyên suốt từ Khung nền, Cách cục, 9 lĩnh vực đời sống, Tứ Hóa 3 tầng đến Điểm hội tụ Vận hạn năm hiện tại bằng ngôn ngữ tiếng Việt mạch lạc, thực tế và mang tính định hướng."
            buttonLabel="Tổng hợp Luận giải Toàn diện 8 Bước"
            profileId={profileId}
            chartId={chart.chartId}
            chart={chart}
            targetYear={chart.annualLayer.targetYear}
            buildContext={() => buildEightStepSynthesisContext(chart)}
            postProcessText={(raw) => validateEightStepOutput(chart, raw).sanitizedText}
            userRequest="Hãy viết bài Tổng hợp toàn bộ lá số theo đúng 5 khối liên kết mạch lạc: (1) Chân dung Cốt lõi & Trục Mệnh – An Thân; (2) Điểm Sáng Lớn Nhất & Điểm Cần Lưu Tâm Nhất trên Toàn Bàn; (3) Liên kết 3 cụm trục đời sống & 6 trục đối cung; (4) Bản đồ Nhân quả Phi Tinh Toàn Lá Số (điểm tụ Lộc/Khoa vs điểm tụ Kỵ); (5) Tổng hợp Vận hạn năm xem và 3–5 chiến lược hành động cụ thể."
          />

          {/* Plain-Language Glossary Accordion */}
          <div className="oriental-card p-4 sm:p-5">
            <button
              type="button"
              onClick={() => setShowGlossary((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
            >
              <span className="flex items-center gap-2 font-serif text-sm font-bold text-foreground sm:text-base">
                <BookOpen className="size-4 text-primary" />
                Từ Điển Chuyển Ngữ Thuật Ngữ Tử Vi Sang Tiếng Việt Đời Thường ({ZIWEI_PLAIN_LANGUAGE_GLOSSARY.length} mục)
              </span>
              {showGlossary ? (
                <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
              )}
            </button>

            {showGlossary && (
              <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {ZIWEI_PLAIN_LANGUAGE_GLOSSARY.map((entry) => (
                  <div
                    key={entry.term}
                    className="rounded-xl border border-border bg-card-soft/50 p-3 text-xs space-y-1"
                  >
                    <div className="font-serif text-sm font-bold text-primary">{entry.term}</div>
                    <div className="font-medium text-foreground">{entry.plainVietnamese}</div>
                    <div className="text-[11px] text-muted-foreground">
                      Ví dụ đời thực: {entry.practicalExample}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
