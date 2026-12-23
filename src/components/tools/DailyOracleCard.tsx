import React, { useState } from 'react';
import { Compass, RefreshCw, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { HEXAGRAMS_FULL } from '@/data/hexagramsFull';
import HexagramSvg from '@/components/ui/HexagramSvg';
import { zenAudioManager } from '@/lib/audio/zenAudioManager';
import type { LineType } from '@/types';

const DAILY_STORAGE_KEY = 'chudich_daily_oracle_v1';

interface StoredDailyOracle {
  dateKey: string;
  hexIndex: number;
  drawnAt: string;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadTodayOracle(): StoredDailyOracle | null {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDailyOracle;
    if (parsed.dateKey === getTodayKey() && typeof parsed.hexIndex === 'number') {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function binaryToLines(binary: string): LineType[] {
  return binary.split('').map((b) => (b === '1' ? 'yang' : 'yin'));
}

export const DailyOracleCard: React.FC = () => {
  const [dailyRecord, setDailyRecord] = useState<StoredDailyOracle | null>(() => loadTodayOracle());
  const [extraIndex, setExtraIndex] = useState<number | null>(null);
  const [isExtraDraw, setIsExtraDraw] = useState(false);

  const activeIdx = isExtraDraw && extraIndex !== null ? extraIndex : dailyRecord?.hexIndex ?? null;
  const activeHex = activeIdx !== null ? HEXAGRAMS_FULL[activeIdx % HEXAGRAMS_FULL.length] : null;

  const handleDrawFirstOfDay = () => {
    zenAudioManager.playSfx('cast');
    const todayKey = getTodayKey();
    // Deterministic-seeded blend with current millisecond for genuine 1-tap oracle draw
    const idx = (Date.now() + new Date().getDate() * 17) % HEXAGRAMS_FULL.length;
    const rec: StoredDailyOracle = {
      dateKey: todayKey,
      hexIndex: idx,
      drawnAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(rec));
    } catch {
      // ignore
    }
    setDailyRecord(rec);
    setIsExtraDraw(false);
    setExtraIndex(null);
  };

  const handleDrawAnotherQuestion = () => {
    zenAudioManager.playSfx('cast');
    const nextIdx = ((activeIdx ?? 0) + 1 + (Date.now() % 61)) % HEXAGRAMS_FULL.length;
    setExtraIndex(nextIdx);
    setIsExtraDraw(true);
  };

  return (
    <section className="oriental-card space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-gold-soft uppercase">
            <Star className="size-3.5 text-primary" />
            Rút Thông Điệp Khai Tâm Mỗi Ngày (1 Chạm)
          </div>
          <h3 className="mt-0.5 mb-0 font-heading text-lg font-bold text-foreground">
            Quẻ Kinh Dịch Soi Sáng Tâm Thái &amp; Công Việc Hôm Nay
          </h3>
        </div>
        {dailyRecord && (
          <Badge variant="outline" className="text-[11px]">
            {isExtraDraw ? 'Quẻ rút thêm cho việc khác' : `Quẻ đầu tiên hôm nay · ${dailyRecord.drawnAt}`}
          </Badge>
        )}
      </div>

      {!activeHex ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-gold bg-accent/30 px-4 py-8 text-center">
          <div className="seal-stamp size-12 text-xl" aria-hidden="true">
            易
          </div>
          <p className="m-0 max-w-md text-xs leading-relaxed text-muted-foreground">
            Tĩnh tâm 3 giây, nghĩ về công việc hoặc tâm thế bạn muốn soi sáng hôm nay, rồi chạm nút bên dưới để rút 1 tấm thẻ Kinh Dịch dành riêng cho ngày hôm nay.
          </p>
          <Button type="button" size="lg" onClick={handleDrawFirstOfDay} className="h-11 rounded-xl px-6 text-xs font-semibold">
            <Compass className="mr-1.5 size-4" aria-hidden="true" />
            Rút Thông Điệp Hôm Nay (1 Chạm)
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-5 rounded-2xl border border-border-gold bg-card-soft/60 p-4 sm:grid-cols-[150px_1fr] sm:p-5">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-3 text-center">
            <span className="text-[10px] font-bold tracking-widest text-gold-soft uppercase">
              Quẻ số {activeHex.no}
            </span>
            <div className="my-2 w-[96px]">
              <HexagramSvg
                lines={binaryToLines(`${activeHex.lower}${activeHex.upper}`)}
                movingLines={[]}
                size="sm"
              />
            </div>
            <strong className="font-heading text-sm text-foreground">{activeHex.name}</strong>
            <span className="font-cjk text-xs text-muted-foreground">{activeHex.chineseName}</span>
          </div>

          <div className="space-y-2.5 text-xs leading-relaxed">
            <div className="font-heading text-base font-bold text-primary">
              {activeHex.name} · {activeHex.pinyin}
            </div>
            <p className="m-0 font-medium text-foreground">{activeHex.judgment || activeHex.overallMeaning}</p>
            {activeHex.image && (
              <p className="m-0 rounded-lg border border-border bg-card px-3 py-2 italic text-muted-foreground">
                “{activeHex.image}”
              </p>
            )}
            <p className="m-0 text-foreground">
              <strong>Ứng dụng ngay hôm nay:</strong>{' '}
              {activeHex.overallMeaning ||
                'Giữ nhịp hành động vững vàng, đối thoại chân thành và ưu tiên giải quyết trọn vẹn một việc quan trọng nhất.'}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isExtraDraw && dailyRecord && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setIsExtraDraw(false)}
                  className="h-8 text-xs"
                >
                  Xem lại Quẻ đầu tiên hôm nay
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleDrawAnotherQuestion}
                className="h-8 text-xs"
              >
                <RefreshCw className="mr-1.5 size-3.5" />
                Rút thêm cho câu hỏi khác
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default DailyOracleCard;
