import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Compass,
  Dices,
  Grid3X3,
  LayoutGrid,
  List,
  RotateCcw,
  ScrollText,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import HexagramSvg from '@/components/ui/HexagramSvg';
import {
  TIEN_THIEN_TRIGRAMS,
  castMeiHua,
  type MeiHuaCastMethod,
  type MeiHuaResult,
} from '@/lib/meihua/meihuaEngine';
import {
  castQiMenBoard,
  type QiMenPalaceCell,
} from '@/lib/qimen/qimenEngine';

type QiMenBoardData = ReturnType<typeof castQiMenBoard>;
import { ModuleAiAdvisor } from '@/components/ai/ModuleAiAdvisor';
import { buildMeiHuaContext, buildQiMenContext } from '@/lib/ai/ziweiContextBuilder';
import { appendDeviceHistory } from '@/lib/storage/deviceCache';
import { sanitizeUserText } from '@/lib/security/sanitize';
import { zenAudioManager } from '@/lib/audio/zenAudioManager';
import type { LineType } from '@/types';
import { cn } from '@/lib/utils';

/** Luo Shu 3×3 visual layout: Top (4, 9, 2), Mid (3, 5, 7), Bottom (8, 1, 6). */
const LUO_SHU_DISPLAY_ORDER = [4, 9, 2, 3, 5, 7, 8, 1, 6] as const;

const MEIHUA_TOPICS = [
  'Sự nghiệp & Dự án',
  'Tài chính & Giao dịch',
  'Tình duyên & Gia đạo',
  'Học vấn & Thi cử',
  'Xuất hành & Di chuyển',
  'Tìm đồ & Sự việc bất ngờ',
] as const;

const QIMEN_TOPICS: ReadonlyArray<{ id: string; label: string; dungThanHint: string }> = [
  { id: 'su_nghiep', label: 'Sự nghiệp & Thăng tiến', dungThanHint: 'Khai Môn · Can Ngày & Can Giờ' },
  { id: 'tai_chinh', label: 'Tài chính & Kinh doanh', dungThanHint: 'Sinh Môn · Mậu Thổ' },
  { id: 'dam_phan', label: 'Đàm phán & Hợp tác', dungThanHint: 'Lục Hợp · Khai Môn · Ất Kỳ' },
  { id: 'tinh_duyen', label: 'Tình duyên & Gia đạo', dungThanHint: 'Lục Hợp · Ất Kỳ & Canh Kim' },
  { id: 'hoc_van', label: 'Học vấn & Hợp đồng', dungThanHint: 'Thiên Phụ · Cảnh Môn · Đinh Kỳ' },
  { id: 'xuat_hanh', label: 'Xuất hành & Phương vị', dungThanHint: 'Cửu Thiên · Tam Cát Môn (Khai–Hưu–Sinh)' },
  { id: 'suc_khoe', label: 'Sức khỏe & Điều dưỡng', dungThanHint: 'Thiên Tâm đối chiếu Thiên Nhuế' },
];

/** Tuần Không branches by Xun Shou (60-Jiazi week head) -> mapped to Luo Shu Palace numbers */
const XUN_KONG_PALACES: Record<string, { branches: string; palaces: number[] }> = {
  'Giáp Tý': { branches: 'Tuất – Hợi', palaces: [6] },
  'Giáp Tuất': { branches: 'Thân – Dậu', palaces: [2, 7] },
  'Giáp Thân': { branches: 'Ngọ – Mùi', palaces: [9, 2] },
  'Giáp Ngọ': { branches: 'Thìn – Tỵ', palaces: [4] },
  'Giáp Thìn': { branches: 'Dần – Mão', palaces: [8, 3] },
  'Giáp Dần': { branches: 'Tý – Sửu', palaces: [1, 8] },
};

/** Dịch Mã (Horse Star) by Hour Branch -> Luo Shu Palace number */
function computeDichMaFromHourPillar(hourPillar: string): { branch: string; palace: number } {
  const b = hourPillar.split(' ')[1] || '';
  if (['Thân', 'Tý', 'Thìn'].includes(b)) return { branch: 'Dần', palace: 8 };
  if (['Dần', 'Ngọ', 'Tuất'].includes(b)) return { branch: 'Thân', palace: 2 };
  if (['Tỵ', 'Dậu', 'Sửu'].includes(b)) return { branch: 'Hợi', palace: 6 };
  return { branch: 'Tỵ', palace: 4 };
}

function hexBitsToLines(lowerBits: string, upperBits: string): LineType[] {
  return `${lowerBits}${upperBits}`.split('').map((b) => (b === '1' ? 'yang' : 'yin'));
}

const DivinationExpansionPage: React.FC = () => {
  const initNow = useMemo(() => new Date(), []);
  const [moduleTab, setModuleTab] = useState<'meihua' | 'qimen'>('meihua');

  // Shared timestamp controls
  const [day, setDay] = useState(initNow.getDate());
  const [month, setMonth] = useState(initNow.getMonth() + 1);
  const [year, setYear] = useState(initNow.getFullYear());
  const [hour, setHour] = useState(initNow.getHours());
  const [minute, setMinute] = useState(initNow.getMinutes());

  // Mai Hoa inputs + committed cast state
  const [mhMethod, setMhMethod] = useState<MeiHuaCastMethod>('time');
  const [mhTopic, setMhTopic] = useState<string>(MEIHUA_TOPICS[0]);
  const [mhQuestion, setMhQuestion] = useState('');
  const [num1, setNum1] = useState(3);
  const [num2, setNum2] = useState(7);
  const [num3, setNum3] = useState(5);
  const [textSeed, setTextSeed] = useState('');
  const [manualUpper, setManualUpper] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>(1);
  const [manualLower, setManualLower] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>(8);
  const [manualMoving, setManualMoving] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [ngoaiUng, setNgoaiUng] = useState('');
  const [mhCastSeq, setMhCastSeq] = useState(0);
  const [committedMh, setCommittedMh] = useState<{
    data: MeiHuaResult;
    method: MeiHuaCastMethod;
    topic: string;
    question: string;
    year: number;
    month: number;
    day: number;
    hour: number;
  } | null>(null);
  const [mhError, setMhError] = useState<string | null>(null);
  const [mhSavedToast, setMhSavedToast] = useState(false);

  // Qi Men inputs + committed board (strictly null until explicit click on "Lập Bàn Kỳ Môn")
  const [qmQuestion, setQmQuestion] = useState('');
  const [qmTopicId, setQmTopicId] = useState<string>(QIMEN_TOPICS[0].id);
  const [qmCastSeq, setQmCastSeq] = useState(0);
  const [committedQm, setCommittedQm] = useState<{
    data: QiMenBoardData;
    topicLabel: string;
    question: string;
  } | null>(null);
  const [qmError, setQmError] = useState<string | null>(null);
  const [selectedQmPalaceNum, setSelectedQmPalaceNum] = useState<number | null>(null);
  const [qmMobileCardView, setQmMobileCardView] = useState(false);
  const [qmSavedToast, setQmSavedToast] = useState(false);

  const selectedQmTopic = useMemo(
    () => QIMEN_TOPICS.find((t) => t.id === qmTopicId) ?? QIMEN_TOPICS[0],
    [qmTopicId],
  );

  const mhResult = useMemo(
    () => ({ data: committedMh?.data ?? null, error: mhError }),
    [committedMh, mhError],
  );

  const qmResult = useMemo(
    () => ({ data: committedQm?.data ?? null, error: qmError }),
    [committedQm, qmError],
  );

  const qmKhongVong = useMemo(() => {
    if (!qmResult.data) return { branches: '—', palaces: [] as number[] };
    return XUN_KONG_PALACES[qmResult.data.xunShou] ?? { branches: '—', palaces: [] };
  }, [qmResult.data]);

  const qmDichMa = useMemo(() => {
    if (!qmResult.data) return { branch: '—', palace: 0 };
    return computeDichMaFromHourPillar(qmResult.data.pillars.hour);
  }, [qmResult.data]);

  const selectedQmCell: QiMenPalaceCell | null = useMemo(() => {
    if (!qmResult.data || selectedQmPalaceNum === null) return null;
    return qmResult.data.palaces.find((p) => p.palaceNumber === selectedQmPalaceNum) ?? null;
  }, [qmResult.data, selectedQmPalaceNum]);

  const handleSetNow = () => {
    const n = new Date();
    setDay(n.getDate());
    setMonth(n.getMonth() + 1);
    setYear(n.getFullYear());
    setHour(n.getHours());
    setMinute(n.getMinutes());
    zenAudioManager.playSfx('click');
  };

  const executeCastMeiHua = (opts: {
    method: MeiHuaCastMethod;
    d: number;
    m: number;
    y: number;
    h: number;
    mi: number;
    n1: number;
    n2: number;
    n3: number;
  }) => {
    try {
      const cleanQ = sanitizeUserText(mhQuestion, 240);
      const cleanNgoai = sanitizeUserText(ngoaiUng, 160);
      const cleanSeed = sanitizeUserText(textSeed, 120);
      const data = castMeiHua({
        method: opts.method,
        topic: mhTopic,
        question: cleanQ,
        year: opts.y,
        month: opts.m,
        day: opts.d,
        hour: opts.h,
        minute: opts.mi,
        num1: opts.n1,
        num2: opts.n2,
        num3: opts.n3,
        textSeed: cleanSeed || undefined,
        manualUpperTrigram: cleanSeed ? undefined : manualUpper,
        manualLowerTrigram: cleanSeed ? undefined : manualLower,
        manualMovingLine: cleanSeed ? undefined : manualMoving,
        ngoaiUng: cleanNgoai,
      });
      setCommittedMh({
        data,
        method: opts.method,
        topic: mhTopic,
        question: cleanQ,
        year: opts.y,
        month: opts.m,
        day: opts.d,
        hour: opts.h,
      });
      setMhError(null);
      setMhCastSeq((n) => n + 1);
      zenAudioManager.playSfx('cast');
    } catch (err) {
      setMhError(err instanceof Error ? err.message : 'Dữ liệu ngày giờ chưa hợp lệ.');
    }
  };

  const handleRandomMeiHuaNumbers = () => {
    const r1 = Math.floor(Math.random() * 99) + 1;
    const r2 = Math.floor(Math.random() * 99) + 1;
    const r3 = Math.floor(Math.random() * 99) + 1;
    setMhMethod('numbers');
    setNum1(r1);
    setNum2(r2);
    setNum3(r3);
    executeCastMeiHua({
      method: 'numbers',
      d: day,
      m: month,
      y: year,
      h: hour,
      mi: minute,
      n1: r1,
      n2: r2,
      n3: r3,
    });
  };

  const handleCastMeiHuaNow = () => {
    let d = day;
    let m = month;
    let y = year;
    let h = hour;
    let mi = minute;
    if (mhMethod === 'time') {
      const n = new Date();
      d = n.getDate();
      m = n.getMonth() + 1;
      y = n.getFullYear();
      h = n.getHours();
      mi = n.getMinutes();
      setDay(d);
      setMonth(m);
      setYear(y);
      setHour(h);
      setMinute(mi);
    }
    executeCastMeiHua({
      method: mhMethod,
      d,
      m,
      y,
      h,
      mi,
      n1: num1,
      n2: num2,
      n3: num3,
    });
  };

  const handleSaveMeiHuaHistory = async () => {
    if (!mhResult.data) return;
    await appendDeviceHistory({
      id: `mh_${Date.now()}`,
      module: 'meihua',
      title: `Mai Hoa: ${mhResult.data.primary.name} → ${mhResult.data.changed.name} (Hào ${mhResult.data.movingLine})`,
      subtitle: `${committedMh?.topic || mhTopic} · ${committedMh?.question || 'Chiêm nghiệm'} · ${mhResult.data.calendarContext.solarLabel}`,
      createdAt: new Date().toISOString(),
    });
    setMhSavedToast(true);
    zenAudioManager.playSfx('complete');
    setTimeout(() => setMhSavedToast(false), 2200);
  };

  const handleResetMeiHua = () => {
    setCommittedMh(null);
    setMhError(null);
    setMhQuestion('');
    setNgoaiUng('');
    setTextSeed('');
    setMhSavedToast(false);
    handleSetNow();
  };

  const handleCastQiMenNow = () => {
    try {
      const cleanQ = sanitizeUserText(qmQuestion, 240);
      const data = castQiMenBoard({ year, month, day, hour, minute });
      setCommittedQm({
        data,
        topicLabel: selectedQmTopic.label,
        question: cleanQ,
      });
      setQmError(null);
      setSelectedQmPalaceNum(data.zhiShiPalaceNumber);
      setQmCastSeq((n) => n + 1);
      zenAudioManager.playSfx('cast');
    } catch (err) {
      setQmError(err instanceof Error ? err.message : 'Dữ liệu ngày giờ chưa hợp lệ.');
    }
  };

  const handleSaveQiMenHistory = async () => {
    if (!qmResult.data) return;
    await appendDeviceHistory({
      id: `qm_${Date.now()}`,
      module: 'qimen',
      title: `Kỳ Môn: ${qmResult.data.dunType} Cục ${qmResult.data.juNumber} · ${committedQm?.topicLabel || selectedQmTopic.label}`,
      subtitle: `${committedQm?.question || selectedQmTopic.label} · ${qmResult.data.timestampLabel}`,
      createdAt: new Date().toISOString(),
    });
    setQmSavedToast(true);
    zenAudioManager.playSfx('complete');
    setTimeout(() => setQmSavedToast(false), 2200);
  };

  const handleResetQiMen = () => {
    setCommittedQm(null);
    setQmError(null);
    setQmQuestion('');
    setSelectedQmPalaceNum(null);
    setQmSavedToast(false);
    handleSetNow();
  };

  return (
    <div className="fade-in mx-auto w-[min(1280px,calc(100%-24px))] space-y-6 py-8">
      {/* Header & Module Switcher */}
      <div className="oriental-card-gold flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
            <span className="seal-stamp size-5 text-[0.65rem]">占</span>
            <span>Chiêm Nghiệm Chuyên Sâu · Tương Tác Đầy Đủ</span>
          </div>
          <h1 className="m-0 font-heading text-2xl font-bold text-foreground">
            Mai Hoa Dịch Số & Thời Gia Kỳ Môn Độn Giáp
          </h1>
          <p className="mt-1 mb-0 text-xs text-muted-foreground">
            Khởi quẻ đa phương thức theo Thiệu Khang Tiết (Mai Hoa) và lập bàn Cửu Cung 3×3 Sách Bổ Chuyển Bàn (Kỳ Môn) kèm luận giải chi tiết.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-card-soft p-1">
          <button
            type="button"
            onClick={() => {
              setModuleTab('meihua');
              zenAudioManager.playSfx('click');
            }}
            className={cn(
              'inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors',
              moduleTab === 'meihua'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <ScrollText className="size-3.5" aria-hidden="true" />
            Mai Hoa Dịch Số
          </button>
          <button
            type="button"
            onClick={() => {
              setModuleTab('qimen');
              zenAudioManager.playSfx('click');
            }}
            className={cn(
              'inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors',
              moduleTab === 'qimen'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Grid3X3 className="size-3.5" />
            Kỳ Môn Độn Giáp (Cửu Cung)
          </button>
        </div>
      </div>

      {/* Shared Date/Time Bar */}
      <div className="oriental-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-foreground">Thời điểm lập quẻ / lập bàn (Dương lịch)</span>
          <Button type="button" size="sm" variant="outline" onClick={handleSetNow} className="min-h-[36px] text-xs">
            Lấy giờ hiện tại
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Ngày DL</label>
            <Input type="number" min={1} max={31} value={day} onChange={(e) => setDay(Number(e.target.value) || 1)} className="h-10 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Tháng DL</label>
            <Input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value) || 1)} className="h-10 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Năm DL</label>
            <Input type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value) || 2026)} className="h-10 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Giờ (0–23)</label>
            <Input type="number" min={0} max={23} value={hour} onChange={(e) => setHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))} className="h-10 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Phút (0–59)</label>
            <Input type="number" min={0} max={59} value={minute} onChange={(e) => setMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))} className="h-10 text-xs" />
          </div>
        </div>
      </div>

      {/* =====================================================================
          MAI HOA DỊCH SỐ WORKSPACE
      ===================================================================== */}
      {moduleTab === 'meihua' && (
        <div className="space-y-5">
          <div className="oriental-card space-y-4 p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-foreground">1. Phương thức khởi quẻ Mai Hoa</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'time', label: 'Thời gian Âm lịch' },
                    { id: 'numbers', label: 'Nhập / Gieo Số' },
                    { id: 'manual', label: 'Theo Chữ / Tự chọn Quẻ' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMhMethod(m.id);
                      zenAudioManager.playSfx('click');
                    }}
                    className={cn(
                      'min-h-[38px] rounded-lg border px-3 py-1.5 font-semibold transition-colors',
                      mhMethod === m.id
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-gold',
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Chủ đề chiêm nghiệm</label>
                <select
                  aria-label="Chủ đề Mai Hoa"
                  value={mhTopic}
                  onChange={(e) => setMhTopic(e.target.value)}
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs text-foreground"
                >
                  {MEIHUA_TOPICS.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Câu hỏi của bạn</label>
                <Input
                  id="meihua-question"
                  placeholder="VD: Tiến độ dự án trong quý tới có thuận lợi không?"
                  value={mhQuestion}
                  onChange={(e) => setMhQuestion(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Ngoại ứng (tùy chọn)</label>
                <Input
                  placeholder="VD: Gió Đông thổi, chuông reo, gặp người..."
                  value={ngoaiUng}
                  onChange={(e) => setNgoaiUng(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>
            </div>

            {mhMethod === 'numbers' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Số Thượng Quái</label>
                  <Input type="number" min={1} value={num1} onChange={(e) => setNum1(Math.max(1, Number(e.target.value) || 1))} className="h-10 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Số Hạ Quái</label>
                  <Input type="number" min={1} value={num2} onChange={(e) => setNum2(Math.max(1, Number(e.target.value) || 1))} className="h-10 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Số phụ (Hào động)</label>
                  <Input type="number" min={1} value={num3} onChange={(e) => setNum3(Math.max(1, Number(e.target.value) || 1))} className="h-10 text-xs" />
                </div>
                <div className="flex items-end">
                  <Button type="button" variant="outline" onClick={handleRandomMeiHuaNumbers} className="h-10 w-full text-xs">
                    <Dices className="mr-1.5 size-4 text-primary" />
                    Gieo số ngẫu nhiên
                  </Button>
                </div>
              </div>
            )}

            {mhMethod === 'manual' && (
              <div className="space-y-3 rounded-xl border border-border bg-card-soft/45 p-3.5">
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">
                    Nhập 2 chữ trở lên để gieo theo số ký tự (để trống nếu muốn tự chọn quẻ bên dưới)
                  </label>
                  <Input
                    placeholder="VD: Thuận Buồm Xuôi Gió"
                    value={textSeed}
                    onChange={(e) => setTextSeed(e.target.value)}
                    className="h-10 bg-background text-xs"
                  />
                </div>
                {!textSeed.trim() && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Chọn Thượng Quái</label>
                      <select
                        value={manualUpper}
                        onChange={(e) => setManualUpper(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8)}
                        className="h-10 rounded-xl border border-input bg-background px-3 text-xs"
                      >
                        {TIEN_THIEN_TRIGRAMS.map((t) => (
                          <option key={t.number} value={t.number}>
                            {t.number}. {t.symbol} {t.name} ({t.element})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Chọn Hạ Quái</label>
                      <select
                        value={manualLower}
                        onChange={(e) => setManualLower(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8)}
                        className="h-10 rounded-xl border border-input bg-background px-3 text-xs"
                      >
                        {TIEN_THIEN_TRIGRAMS.map((t) => (
                          <option key={t.number} value={t.number}>
                            {t.number}. {t.symbol} {t.name} ({t.element})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Chọn Hào Động (1–6)</label>
                      <select
                        value={manualMoving}
                        onChange={(e) => setManualMoving(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6)}
                        className="h-10 rounded-xl border border-input bg-background px-3 text-xs"
                      >
                        {[1, 2, 3, 4, 5, 6].map((ln) => (
                          <option key={ln} value={ln}>
                            Hào {ln} {ln <= 3 ? '(Hạ quái động → Thượng là Thể)' : '(Thượng quái động → Hạ là Thể)'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Explicit Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <Button type="button" onClick={handleCastMeiHuaNow} className="min-h-[44px] px-5 text-xs font-semibold">
                <ScrollText className="mr-1.5 size-4" aria-hidden="true" />
                Lập Quẻ Mai Hoa
              </Button>
              <Button type="button" variant="outline" onClick={handleRandomMeiHuaNumbers} className="min-h-[44px] text-xs">
                <Dices className="mr-1.5 size-4 text-gold" />
                Gieo Ngẫu Nhiên
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!mhResult.data}
                onClick={() => void handleSaveMeiHuaHistory()}
                className="min-h-[44px] text-xs"
              >
                {mhSavedToast ? <Check className="mr-1.5 size-4 text-gold" /> : <BookmarkPlus className="mr-1.5 size-4" />}
                {mhSavedToast ? 'Đã lưu lịch sử' : 'Lưu lịch sử'}
              </Button>
              <Button type="button" variant="ghost" onClick={handleResetMeiHua} className="min-h-[44px] text-xs">
                <RotateCcw className="mr-1.5 size-4" />
                Làm mới
              </Button>
            </div>
          </div>

          {mhResult.error && (
            <div className="oriental-card border-destructive/40 p-4 text-xs text-destructive">
              {mhResult.error}
            </div>
          )}

          {!mhResult.data && (
            <div className="oriental-card flex flex-col items-center justify-center gap-3 border-dashed px-6 py-12 text-center">
              <div className="seal-stamp size-12 text-xl" aria-hidden="true">
                梅
              </div>
              <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                Sẵn Sàng Khởi Quẻ Mai Hoa Dịch Số
              </h3>
              <p className="m-0 max-w-lg text-xs leading-relaxed text-muted-foreground">
                <strong>Bước 1:</strong> Chọn phương thức khởi quẻ, nhập câu hỏi &amp; thời điểm chiêm nghiệm ở khung trên.
                <br />
                <strong>Bước 2:</strong> Nhấn nút <strong>“Lập Quẻ Mai Hoa”</strong> (hoặc <strong>“Gieo Ngẫu Nhiên”</strong>) để tính Quẻ Chủ – Quẻ Hỗ – Quẻ Biến và phân tích Thể – Dụng.
              </p>
            </div>
          )}

          {mhResult.data && (
            <>
              {/* Visual 3-Hexagram Display with Animated 6 Lines + Glowing Moving Line */}
              <div key={mhCastSeq} className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {(
                  [
                    {
                      label: 'Quẻ Chủ (Bản Quái)',
                      hex: mhResult.data.primary,
                      moving: [mhResult.data.movingLine],
                      accent: 'border-primary',
                    },
                    {
                      label: 'Quẻ Hỗ (Quá Trình)',
                      hex: mhResult.data.nuclear,
                      moving: [],
                      accent: 'border-gold',
                    },
                    {
                      label: 'Quẻ Biến (Kết Cục)',
                      hex: mhResult.data.changed,
                      moving: [mhResult.data.movingLine],
                      accent: 'border-cinnabar/60',
                    },
                  ] as const
                ).map((card, idx) => (
                  <div
                    key={card.label}
                    className={cn('oriental-card palace-reveal space-y-3 p-5 text-xs', card.accent)}
                    style={{ animationDelay: `${idx * 70}ms` }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gold-soft uppercase">{card.label}</span>
                      <Badge variant="outline">Quẻ #{card.hex.no}</Badge>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-heading text-lg font-bold text-foreground">{card.hex.name}</div>
                        <div className="text-muted-foreground">
                          Thượng {card.hex.upper.name} ({card.hex.upper.element}) / Hạ {card.hex.lower.name} ({card.hex.lower.element})
                        </div>
                      </div>
                      <span className="font-cjk text-3xl leading-none text-primary">{card.hex.symbol}</span>
                    </div>

                    <div className="mx-auto max-w-[200px] rounded-xl border border-border/60 bg-card-soft/45 p-2.5">
                      <HexagramSvg
                        lines={hexBitsToLines(card.hex.lower.bits, card.hex.upper.bits)}
                        movingLines={[...card.moving]}
                        size="sm"
                      />
                    </div>

                    {card.hex.judgment && (
                      <p className="m-0 rounded-lg bg-card-soft/60 p-2.5 leading-relaxed text-muted-foreground">
                        {card.hex.judgment}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="oriental-card-gold space-y-3 p-5 text-xs leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                    Phân Tích Thể – Dụng & Vượng Suy (Hào Động: Hào {mhResult.data.movingLine})
                  </h3>
                  <Badge variant="default">
                    Thể: {mhResult.data.theDung.theTrigram.name} ({mhResult.data.theDung.theTrigram.element} ·{' '}
                    {mhResult.data.theDung.theSeasonalStrength})
                  </Badge>
                </div>
                <p className="m-0 text-foreground">{mhResult.data.theDung.qualitativeAssessment}</p>
                <div className="grid grid-cols-1 gap-2 text-muted-foreground md:grid-cols-2">
                  <div>
                    <strong>Phương vị Hậu Thiên (Thể / Dụng):</strong>{' '}
                    {mhResult.data.theDung.theTrigram.directionHauThien} /{' '}
                    {mhResult.data.theDung.dungTrigram.directionHauThien}
                  </div>
                  <div>
                    <strong>Lịch pháp & Khí tiết:</strong> {mhResult.data.calendarContext.lunarLabel} · Giờ{' '}
                    {mhResult.data.calendarContext.hourBranch} · {mhResult.data.calendarContext.seasonLabel}
                  </div>
                </div>
                {mhResult.data.ngoaiUngNote && (
                  <div className="rounded-lg border border-border bg-card p-2.5 text-foreground">
                    <strong>Ngoại ứng ghi nhận:</strong> {mhResult.data.ngoaiUngNote}
                  </div>
                )}
              </div>

              <ModuleAiAdvisor
                mode="meihua"
                scopeId={`meihua_${mhResult.data.primary.no}_${mhResult.data.movingLine}_${year}-${month}-${day}-${hour}`}
                subKey={`mh_${mhMethod}_${mhCastSeq}`}
                title={`Luận Giải Mai Hoa Dịch Số — Quẻ ${mhResult.data.primary.name}`}
                subtitle="Giải thích rõ Quẻ Chủ – Quẻ Hỗ – Quẻ Biến, cơ chế sinh khắc Thể – Dụng theo 4 mùa và lời khuyên hành động thực tế."
                buttonLabel="Xem Luận Giải Mai Hoa"
                targetYear={year}
                buildContext={() => buildMeiHuaContext(mhResult.data!, `${mhTopic}: ${mhQuestion}`)}
                userRequest={`Hãy luận giải ngọn ngành quẻ Mai Hoa ${mhResult.data.primary.name} (động hào ${mhResult.data.movingLine}, biến ${mhResult.data.changed.name}) cho chủ đề ${mhTopic}, câu hỏi: "${mhQuestion.trim() || 'Chiêm nghiệm diễn biến sự việc hiện tại'}".`}
              />
            </>
          )}
        </div>
      )}

      {/* =====================================================================
          KỲ MÔN ĐỘN GIÁP WORKSPACE
      ===================================================================== */}
      {moduleTab === 'qimen' && (
        <div className="space-y-5">
          {/* Qi Men Question + Topic/Dụng Thần + Action Bar */}
          <div className="oriental-card space-y-4 p-5 text-xs">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Chủ đề & Dụng Thần Kỳ Môn</label>
                <select
                  aria-label="Chọn chủ đề Kỳ Môn"
                  value={qmTopicId}
                  onChange={(e) => setQmTopicId(e.target.value)}
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs text-foreground"
                >
                  {QIMEN_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} ({t.dungThanHint})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Câu hỏi chiêm nghiệm Kỳ Môn</label>
                <Input
                  id="qimen-question"
                  placeholder="VD: Đàm phán hợp đồng tuần này nên chọn hướng và chiến lược nào?"
                  value={qmQuestion}
                  onChange={(e) => setQmQuestion(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={handleCastQiMenNow} className="min-h-[44px] px-5 text-xs font-semibold">
                  <Compass className="mr-1.5 size-4" />
                  Lập Bàn Kỳ Môn
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!qmResult.data}
                  onClick={() => void handleSaveQiMenHistory()}
                  className="min-h-[44px] text-xs"
                >
                  {qmSavedToast ? <Check className="mr-1.5 size-4 text-gold" /> : <BookmarkPlus className="mr-1.5 size-4" />}
                  {qmSavedToast ? 'Đã lưu lịch sử' : 'Lưu lịch sử'}
                </Button>
                <Button type="button" variant="ghost" onClick={handleResetQiMen} className="min-h-[44px] text-xs">
                  <RotateCcw className="mr-1.5 size-4" />
                  Làm mới
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setQmMobileCardView((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-gold sm:hidden"
              >
                {qmMobileCardView ? <LayoutGrid className="size-3.5" /> : <List className="size-3.5" />}
                {qmMobileCardView ? 'Xem lưới 3×3' : 'Xem dạng Thẻ'}
              </button>
            </div>
          </div>

          {qmResult.error && (
            <div className="oriental-card border-destructive/40 p-4 text-xs text-destructive">
              {qmResult.error}
            </div>
          )}

          {!qmResult.data && (
            <div className="oriental-card flex flex-col items-center justify-center gap-3 border-dashed px-6 py-12 text-center">
              <div className="seal-stamp size-12 text-xl" aria-hidden="true">
                奇
              </div>
              <h3 className="m-0 font-heading text-lg font-bold text-foreground">
                Sẵn Sàng Lập Bàn Thời Gia Kỳ Môn Độn Giáp
              </h3>
              <p className="m-0 max-w-lg text-xs leading-relaxed text-muted-foreground">
                <strong>Bước 1:</strong> Chọn chủ đề Dụng Thần, nhập câu hỏi &amp; thời điểm cần chiêm nghiệm ở khung trên.
                <br />
                <strong>Bước 2:</strong> Nhấn nút <strong>“Lập Bàn Kỳ Môn”</strong> để an Cửu Cung 3×3, Trực Phù – Trực Sử, Cửu Tinh, Bát Môn và Bát Thần.
              </p>
            </div>
          )}

          {qmResult.data && (
            <>
              <div className="oriental-card-gold flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-heading text-lg font-bold text-foreground">
                    <Compass className="size-4 text-primary" />
                    {qmResult.data.dunType} Cục {qmResult.data.juNumber} · {qmResult.data.yuanName} ({qmResult.data.solarTerm})
                  </div>
                  <div className="text-muted-foreground">
                    Tứ Trụ: <strong>{qmResult.data.pillars.year}</strong> ·{' '}
                    <strong>{qmResult.data.pillars.month}</strong> ·{' '}
                    <strong>{qmResult.data.pillars.day}</strong> ·{' '}
                    <strong>{qmResult.data.pillars.hour}</strong> | Tuần Thủ:{' '}
                    <strong>
                      {qmResult.data.xunShou} ({qmResult.data.xunShouHiddenStem})
                    </strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="default">Trực Phù: {qmResult.data.zhiFuStar}</Badge>
                  <Badge variant="outline">Trực Sử: {qmResult.data.zhiShiDoor}</Badge>
                  <Badge variant="outline">Không Vong: {qmKhongVong.branches}</Badge>
                  <Badge variant="outline">Dịch Mã: {qmDichMa.branch} (Cung {qmDichMa.palace})</Badge>
                </div>
              </div>

              {/* Interactive 3×3 Luo Shu Nine Palaces Grid (or Mobile Card View) */}
              <div
                key={qmCastSeq}
                className={cn(
                  'grid gap-3',
                  qmMobileCardView ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3',
                )}
              >
                {LUO_SHU_DISPLAY_ORDER.map((palaceNum, idx) => {
                  const cell = qmResult.data!.palaces.find((p) => p.palaceNumber === palaceNum)!;
                  const isCenter = palaceNum === 5;
                  const isSelected = selectedQmPalaceNum === palaceNum;
                  const isKhong = qmKhongVong.palaces.includes(palaceNum);
                  const isMa = qmDichMa.palace === palaceNum;

                  return (
                    <button
                      type="button"
                      key={palaceNum}
                      onClick={() => {
                        setSelectedQmPalaceNum(palaceNum);
                        zenAudioManager.playSfx('click');
                      }}
                      style={{ animationDelay: `${idx * 35}ms` }}
                      className={cn(
                        'oriental-card palace-reveal flex min-h-[164px] w-full flex-col justify-between p-4 text-left text-xs transition-all hover:border-gold',
                        isCenter && 'border-dashed bg-card-soft/60',
                        cell.isZhiFuPalace && 'border-2 border-primary bg-primary/10',
                        cell.isZhiShiPalace && !cell.isZhiFuPalace && 'border-border-gold bg-accent/35',
                        isSelected && 'ring-2 ring-gold',
                      )}
                    >
                      <div className="flex w-full items-start justify-between gap-1 border-b border-border/70 pb-1.5">
                        <div>
                          <span className="font-heading text-sm font-bold text-foreground">
                            Cung {cell.palaceNumber} · {cell.trigram}
                          </span>
                          <span className="ml-1.5 text-[0.7rem] text-muted-foreground">
                            ({cell.direction} · {cell.element})
                          </span>
                        </div>
                        <span className="font-semibold text-gold-soft">{cell.deity}</span>
                      </div>

                      <div className="my-2 grid w-full grid-cols-2 gap-2">
                        <div>
                          <div className="text-[0.68rem] text-muted-foreground">Cửu Tinh</div>
                          <div className="font-bold text-foreground">{cell.star}</div>
                        </div>
                        <div>
                          <div className="text-[0.68rem] text-muted-foreground">Bát Môn</div>
                          <div className="font-bold text-primary">{cell.door}</div>
                        </div>
                      </div>

                      <div className="flex w-full flex-wrap items-center justify-between gap-1 border-t border-border/60 pt-1.5">
                        <div className="flex gap-2">
                          <span>
                            Thiên: <strong>{cell.heavenStem ?? '—'}</strong>
                          </span>
                          <span>
                            Địa: <strong>{cell.earthStem}</strong>
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {cell.isZhiFuPalace && <Badge variant="default" className="text-[0.6rem]">Trực Phù</Badge>}
                          {cell.isZhiShiPalace && <Badge variant="outline" className="text-[0.6rem]">Trực Sử</Badge>}
                          {cell.hasSanQi && <Badge variant="secondary" className="text-[0.6rem]">Tam Kỳ</Badge>}
                          {isKhong && <Badge variant="outline" className="border-cinnabar/50 text-[0.6rem] text-cinnabar-text">Không</Badge>}
                          {isMa && <Badge variant="outline" className="border-gold text-[0.6rem] text-gold-soft">Mã</Badge>}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Palace Deep Inspector */}
              {selectedQmCell && (
                <div className="oriental-card-gold space-y-2 p-4 text-xs leading-relaxed">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 font-heading text-base font-bold text-foreground">
                      Chi Tiết Cung {selectedQmCell.palaceNumber} · {selectedQmCell.trigram} ({selectedQmCell.direction} · Hành {selectedQmCell.element})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedQmPalaceNum(null)}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Đóng chi tiết
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg bg-card-soft/60 p-2.5">
                      <div className="text-[11px] text-muted-foreground">Bát Thần (Khí trường)</div>
                      <div className="font-bold text-gold-soft">{selectedQmCell.deity}</div>
                    </div>
                    <div className="rounded-lg bg-card-soft/60 p-2.5">
                      <div className="text-[11px] text-muted-foreground">Cửu Tinh (Thiên thời)</div>
                      <div className="font-bold text-foreground">{selectedQmCell.star}</div>
                    </div>
                    <div className="rounded-lg bg-card-soft/60 p-2.5">
                      <div className="text-[11px] text-muted-foreground">Bát Môn (Nhân sự)</div>
                      <div className="font-bold text-primary">{selectedQmCell.door}</div>
                    </div>
                    <div className="rounded-lg bg-card-soft/60 p-2.5">
                      <div className="text-[11px] text-muted-foreground">Thiên Can / Địa Can</div>
                      <div className="font-bold text-foreground">
                        {selectedQmCell.heavenStem ?? '—'} trên {selectedQmCell.earthStem}
                        {qmKhongVong.palaces.includes(selectedQmCell.palaceNumber) ? ' · Không Vong' : ''}
                        {qmDichMa.palace === selectedQmCell.palaceNumber ? ' · Dịch Mã' : ''}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {qmResult.data.detectedPatterns.length > 0 && (
                <div className="oriental-card space-y-1.5 p-4 text-xs">
                  <div className="font-bold text-foreground">Cách Cục Kỳ Môn Phát Hiện:</div>
                  <ul className="m-0 list-disc space-y-1 pl-5 text-muted-foreground">
                    {qmResult.data.detectedPatterns.map((pat, i) => (
                      <li key={i}>{pat}</li>
                    ))}
                  </ul>
                </div>
              )}

              <ModuleAiAdvisor
                mode="qimen"
                scopeId={`qimen_${year}-${month}-${day}-${hour}_${qmResult.data.dunType}_${qmResult.data.juNumber}_${qmTopicId}`}
                subKey={`qimen_${qmCastSeq}`}
                title={`Luận Giải Kỳ Môn Độn Giáp — ${qmResult.data.dunType} Cục ${qmResult.data.juNumber}`}
                subtitle={`Dụng Thần trọng tâm: ${selectedQmTopic.label} (${selectedQmTopic.dungThanHint}). Bấm vào từng cung trên bàn 3×3 để đối chiếu chi tiết.`}
                buttonLabel="Xem Luận Giải Kỳ Môn"
                targetYear={year}
                buildContext={() =>
                  `${buildQiMenContext(qmResult.data!, `${selectedQmTopic.label}: ${qmQuestion}`)}\n- Dụng Thần ưu tiên: ${selectedQmTopic.dungThanHint}\n- Tuần Không: ${qmKhongVong.branches} (Cung ${qmKhongVong.palaces.join(', ')}) | Dịch Mã: ${qmDichMa.branch} (Cung ${qmDichMa.palace})`
                }
                userRequest={`Hãy luận giải cục diện Thời gia Kỳ Môn Độn Giáp (${qmResult.data.dunType} Cục ${qmResult.data.juNumber}, Trực Phù ${qmResult.data.zhiFuStar}, Trực Sử ${qmResult.data.zhiShiDoor}) cho chủ đề "${selectedQmTopic.label}" — câu hỏi: "${qmQuestion.trim() || 'Đánh giá thời cơ và phương vị thuận lợi'}".`}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default DivinationExpansionPage;
