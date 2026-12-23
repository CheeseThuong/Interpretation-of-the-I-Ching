import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CalendarDays, Compass, Hash, Phone, Scissors } from 'lucide-react';
import type { ZiWeiChart } from '@/lib/ziwei';
import {
  ensureDeviceCacheReady,
  listProfiles,
  listProfilesSync,
  subscribeDeviceCache,
  type StoredProfileRecord,
} from '@/lib/storage/deviceCache';
import { DailyEnergyCard } from '@/components/tools/DailyEnergyCard';
import { DailyQuoteCard } from '@/components/tools/DailyQuoteCard';
import { UpcomingEventsCard } from '@/components/tools/UpcomingEventsCard';
import { DailyOracleCard } from '@/components/tools/DailyOracleCard';
import type { ExtensionToolTab } from '@/components/tools/ExtensionsHubPage';

interface HomeDailySectionProps {
  onOpenExtensionTool: (tool: ExtensionToolTab) => void;
}

const ACTIVE_PROFILE_STORAGE_KEY = 'chudich_active_profile_id_v6';

export const HomeDailySection: React.FC<HomeDailySectionProps> = ({
  onOpenExtensionTool,
}) => {
  const [profiles, setProfiles] = useState<StoredProfileRecord[]>(() => listProfilesSync());

  useEffect(() => {
    let alive = true;
    const sync = async () => {
      await ensureDeviceCacheReady();
      const list = await listProfiles();
      if (alive) setProfiles(list);
    };
    void sync();
    const unsub = subscribeDeviceCache(() => void sync());
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const activeProfile = useMemo(() => {
    const savedId = (() => {
      try {
        return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY) || '';
      } catch {
        return '';
      }
    })();
    return profiles.find((p) => p.id === savedId) ?? profiles[0] ?? null;
  }, [profiles]);

  const [loadedChart, setLoadedChart] = useState<{ profileId: string; chart: ZiWeiChart } | null>(
    null,
  );

  useEffect(() => {
    if (!activeProfile) return;
    let cancelled = false;
    void import('@/lib/ziwei')
      .then(({ calculateZiWeiChart }) => {
        if (cancelled) return;
        try {
          setLoadedChart({
            profileId: activeProfile.id,
            chart: calculateZiWeiChart(activeProfile.input),
          });
        } catch {
          setLoadedChart(null);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadedChart(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeProfile]);

  const activeChart: ZiWeiChart | null =
    activeProfile && loadedChart?.profileId === activeProfile.id ? loadedChart.chart : null;

  const quickTools: ReadonlyArray<{
    id: ExtensionToolTab;
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'trachnhat',
      title: 'Ngày Giờ Đẹp (0–100%)',
      desc: 'Heatmap cả tháng, 12 khung giờ & lọc ngày theo việc',
      icon: CalendarCheck,
    },
    {
      id: 'haircut',
      title: 'Ngày Đẹp Cắt Tóc (%)',
      desc: 'Chấm điểm 0–100% theo lịch 30 ngày ÂL, Trực & tuổi',
      icon: Scissors,
    },
    {
      id: 'events',
      title: 'Lễ Tết & Ngày Phật Giáo',
      desc: 'Đếm ngược 30–90 ngày tới, Mùng 1, Rằm & Lục/Thập Trai',
      icon: CalendarDays,
    },
    {
      id: 'numbers',
      title: 'SĐT & Biển Số Xe',
      desc: 'Chấm điểm Sim & Biển số 4/5 số đồng bộ lá số',
      icon: Phone,
    },
    {
      id: 'battrach',
      title: 'La Bàn Bát Trạch',
      desc: '4 Hướng Cát / 4 Hướng Hung & la bàn xoay trực quan',
      icon: Compass,
    },
    {
      id: 'numerology',
      title: 'Thần Số Học Đồng Bộ',
      desc: 'Số Chủ Đạo, Năm Cá Nhân & 4 Đỉnh Cao Cuộc Đời',
      icon: Hash,
    },
  ];

  return (
    <section className="mx-auto w-[min(var(--container),calc(100%-24px))] max-w-full space-y-6 py-4 sm:w-[min(var(--container),calc(100%-32px))] sm:py-6">
      <DailyQuoteCard />

      <DailyEnergyCard
        chart={activeChart}
        onOpenFullCalendar={() => onOpenExtensionTool('trachnhat')}
      />

      <UpcomingEventsCard
        compact
        defaultWindowDays={60}
        onOpenFull={() => onOpenExtensionTool('events')}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {quickTools.map(({ id, title, desc, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onOpenExtensionTool(id)}
            className="oriental-card flex items-start gap-3 p-4 text-left transition-all hover:border-gold hover:shadow-md"
          >
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-gold bg-accent text-primary">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="font-heading text-sm font-bold text-foreground">{title}</div>
              <div className="mt-0.5 text-xs leading-snug text-muted-foreground">{desc}</div>
            </div>
          </button>
        ))}
      </div>

      <DailyOracleCard />
    </section>
  );
};

export default HomeDailySection;

