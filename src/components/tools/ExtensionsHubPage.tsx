import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  Compass,
  Hash,
  Phone,
  Scissors,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import type { ZiWeiChart } from '@/lib/ziwei';
import {
  ensureDeviceCacheReady,
  listProfiles,
  listProfilesSync,
  subscribeDeviceCache,
  type StoredProfileRecord,
} from '@/lib/storage/deviceCache';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const TrachNhatView = lazy(() =>
  import('@/components/ziwei/TrachNhatView').then((m) => ({ default: m.TrachNhatView })),
);
const FengShuiMultiYearView = lazy(() => import('./FengShuiMultiYearView'));
const FengShuiNumbersView = lazy(() => import('./FengShuiNumbersView'));
const BatTrachCompassView = lazy(() => import('./BatTrachCompassView'));
const NumerologyView = lazy(() => import('./NumerologyView'));
const DailyEnergyCard = lazy(() => import('./DailyEnergyCard'));
const DailyOracleCard = lazy(() => import('./DailyOracleCard'));
const DailyQuoteCard = lazy(() => import('./DailyQuoteCard'));
const UpcomingEventsCard = lazy(() => import('./UpcomingEventsCard'));
const HaircutCalendarView = lazy(() => import('./HaircutCalendarView'));

function ToolPanelFallback() {
  return (
    <div className="oriental-card space-y-4 p-5">
      <Skeleton className="h-7 w-60" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

export type ExtensionToolTab =
  | 'daily'
  | 'fengshui'
  | 'trachnhat'
  | 'haircut'
  | 'events'
  | 'numbers'
  | 'battrach'
  | 'numerology'
  | 'oracle';

interface ExtensionsHubPageProps {
  initialTool?: ExtensionToolTab;
  onGoToZiWei?: () => void;
}

const ACTIVE_PROFILE_STORAGE_KEY = 'chudich_active_profile_id_v6';

const TOOL_TABS: ReadonlyArray<{
  id: ExtensionToolTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'daily', label: 'Vận Trình Hôm Nay', icon: Sun },
  { id: 'fengshui', label: 'Phong Thủy Đa Niên', icon: Sparkles },
  { id: 'trachnhat', label: 'Ngày Giờ Đẹp (%)', icon: CalendarCheck },
  { id: 'haircut', label: 'Ngày Đẹp Cắt Tóc (%)', icon: Scissors },
  { id: 'events', label: 'Lễ Tết & Phật Giáo', icon: CalendarDays },
  { id: 'numbers', label: 'SĐT & Biển Số Xe', icon: Phone },
  { id: 'battrach', label: 'La Bàn Bát Trạch', icon: Compass },
  { id: 'numerology', label: 'Thần Số Học', icon: Hash },
  { id: 'oracle', label: 'Thông Điệp Khai Tâm', icon: Star },
];

export const ExtensionsHubPage: React.FC<ExtensionsHubPageProps> = ({
  initialTool = 'trachnhat',
  onGoToZiWei,
}) => {
  const [activeTool, setActiveTool] = useState<ExtensionToolTab>(initialTool);
  const [profiles, setProfiles] = useState<StoredProfileRecord[]>(() => listProfilesSync());
  const [selectedProfileId, setSelectedProfileId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    let alive = true;
    const sync = async () => {
      await ensureDeviceCacheReady();
      const list = await listProfiles();
      if (!alive) return;
      setProfiles(list);
      const savedId = (() => {
        try {
          return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY) || '';
        } catch {
          return '';
        }
      })();
      if (savedId && list.some((p) => p.id === savedId)) {
        setSelectedProfileId(savedId);
      } else if (list.length > 0 && !selectedProfileId) {
        setSelectedProfileId(list[0].id);
      }
    };
    void sync();
    const unsub = subscribeDeviceCache(() => void sync());
    return () => {
      alive = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId) ?? profiles[0] ?? null,
    [profiles, selectedProfileId],
  );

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

  return (
    <div className="mx-auto w-[min(var(--container),calc(100%-24px))] max-w-full space-y-5 py-6 sm:w-[min(var(--container),calc(100%-32px))] sm:py-8">
      {/* Unified Header + Active Profile Selector */}
      <div className="oriental-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <Compass className="size-3.5 text-primary" aria-hidden="true" />
              Hệ Sinh Thái Phong Thủy &amp; Tiện Ích Đồng Bộ Lá Số
            </div>
            <h1 className="m-0 font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Ngày Giờ Đẹp · Phong Thủy Số · La Bàn Bát Trạch · Thần Số Học
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {profiles.length > 0 ? (
              <div className="flex items-center gap-2">
                <label htmlFor="ext-profile-select" className="text-muted-foreground font-medium">
                  Hồ sơ đồng bộ:
                </label>
                <select
                  id="ext-profile-select"
                  value={activeProfile?.id || ''}
                  onChange={(e) => {
                    setSelectedProfileId(e.target.value);
                    try {
                      localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, e.target.value);
                    } catch {
                      // ignore
                    }
                  }}
                  className="h-9 rounded-xl border border-border-gold bg-card px-3 text-xs font-semibold text-foreground"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              onGoToZiWei && (
                <button
                  type="button"
                  onClick={onGoToZiWei}
                  className="rounded-xl border border-border-gold bg-accent px-3 py-2 text-xs font-semibold text-foreground hover:border-primary"
                >
                  Lập lá số Tử Vi để đồng bộ tự động →
                </button>
              )
            )}
          </div>
        </div>

        {/* Sub-navigation Pills */}
        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
          {TOOL_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTool(id)}
              className={cn(
                'inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                activeTool === id
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-card-soft/60 text-muted-foreground hover:border-gold hover:text-foreground',
              )}
            >
              <Icon className="size-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tool Panels */}
      <Suspense fallback={<ToolPanelFallback />}>
        {activeTool === 'daily' && (
          <div className="space-y-5">
            <DailyQuoteCard />
            <DailyEnergyCard chart={activeChart} onOpenFullCalendar={() => setActiveTool('trachnhat')} />
            <UpcomingEventsCard compact onOpenFull={() => setActiveTool('events')} />
            <DailyOracleCard />
          </div>
        )}

        {activeTool === 'fengshui' && (
          <FengShuiMultiYearView chart={activeChart} profileId={activeProfile?.id} />
        )}

        {activeTool === 'trachnhat' && (
          <TrachNhatView chart={activeChart} profileId={activeProfile?.id} />
        )}

        {activeTool === 'haircut' && <HaircutCalendarView chart={activeChart} />}

        {activeTool === 'events' && <UpcomingEventsCard defaultWindowDays={90} />}

        {activeTool === 'numbers' && <FengShuiNumbersView chart={activeChart} />}

        {activeTool === 'battrach' && <BatTrachCompassView chart={activeChart} />}

        {activeTool === 'numerology' && <NumerologyView chart={activeChart} />}

        {activeTool === 'oracle' && <DailyOracleCard />}
      </Suspense>
    </div>
  );
};

export default ExtensionsHubPage;

