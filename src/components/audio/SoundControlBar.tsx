import React, { useEffect, useRef, useState } from 'react';
import { Bell, Clock, Music2, SunMedium, Volume2, VolumeX, X } from 'lucide-react';
import { SLEEP_TIMER_OPTIONS, ZEN_AMBIENCE_LIST } from '@/lib/audio/zenAudioManager';
import { useZenAudio } from '@/contexts/AudioContext';
import { cn } from '@/lib/utils';

interface SoundControlBarProps {
  effectsEnabled: boolean;
  onToggleEffects: () => void;
}

export const SoundControlBar: React.FC<SoundControlBarProps> = ({
  effectsEnabled,
  onToggleEffects,
}) => {
  const [open, setOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const {
    audio,
    setBgmEnabled,
    setSfxEnabled,
    setAmbience,
    setBgmVolume,
    setSfxVolume,
    setSleepTimer,
    playSfx,
  } = useZenAudio();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Refresh remaining sleep timer display once every 30s while popover is open and timer is armed
  useEffect(() => {
    if (!open || !audio.sleepTimerEndsAt) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [open, audio.sleepTimerEndsAt]);

  const anySoundOn = audio.audioSupported && (audio.bgmEnabled || audio.sfxEnabled);
  const activeTrack = ZEN_AMBIENCE_LIST.find((t) => t.id === audio.ambience) ?? ZEN_AMBIENCE_LIST[0];
  const remainingMins =
    audio.sleepTimerEndsAt && audio.isPlaying
      ? Math.max(1, Math.ceil((audio.sleepTimerEndsAt - nowMs) / 60_000))
      : null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          playSfx('click');
        }}
        aria-label="Điều khiển nhạc thiền tĩnh tâm Phật giáo và hiệu ứng"
        aria-expanded={open}
        title="Nhạc Thiền Tĩnh Tâm Phật Giáo, hẹn giờ tự tắt & hiệu ứng giao diện"
        className={cn(
          'relative inline-flex size-11 items-center justify-center rounded-xl border text-xs font-medium transition-colors',
          audio.isPlaying
            ? 'border-gold bg-accent text-foreground shadow-xs'
            : 'border-border bg-card text-foreground hover:border-gold',
        )}
      >
        {anySoundOn ? (
          <Volume2 className="size-4 text-primary" aria-hidden="true" />
        ) : (
          <VolumeX className="size-4 text-muted-foreground" aria-hidden="true" />
        )}
        {audio.isPlaying && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 size-2 rounded-full bg-gold ring-2 ring-card"
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Bảng điều khiển nhạc thiền tĩnh tâm Phật giáo"
          className="fixed inset-x-3 top-[74px] z-[75] max-h-[82dvh] max-w-[380px] overflow-y-auto rounded-2xl border border-border-gold bg-card p-4 shadow-2xl safe-pb sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[368px]"
        >
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Bell className="size-4 text-gold" aria-hidden="true" />
              <span>Nhạc Thiền Tĩnh Tâm Phật Giáo</span>
            </div>
            <button
              type="button"
              aria-label="Đóng bảng âm thanh"
              onClick={() => setOpen(false)}
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-card-soft hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-3 space-y-3.5 text-xs">
            {/* Buddhist Zen Meditation Space Player + 4 Tracks + Volume + Sleep Timer */}
            <div className="space-y-2.5 rounded-xl border border-border-gold/70 bg-card-soft/55 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Music2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{activeTrack.label}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {!audio.audioSupported
                      ? 'Trình duyệt hiện chưa hỗ trợ phát âm thanh'
                      : audio.pendingResume
                        ? 'Chạm nút Bật để tiếp tục phát mượt mà'
                        : audio.isPlaying
                          ? remainingMins
                            ? `Đang phát êm dịu · Tự tắt sau ~${remainingMins} phút`
                            : 'Đang phát liên tục xuyên suốt khi chuyển trang'
                          : '4 không gian thiền tĩnh tâm · Fade-in/out êm ái'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  onClick={() => setBgmEnabled(!audio.bgmEnabled || audio.pendingResume)}
                  className={cn(
                    'min-h-[44px] shrink-0 rounded-lg px-3.5 text-[11px] font-bold transition-colors disabled:opacity-45',
                    audio.isPlaying
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border-gold bg-background text-foreground hover:border-gold',
                  )}
                >
                  {audio.isPlaying ? 'Đang phát' : audio.pendingResume ? 'Tiếp tục' : 'Bật nhạc'}
                </button>
              </div>

              {/* 4 Curated Buddhist Zen Soundscapes */}
              <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Chọn bản nhạc thiền Phật giáo">
                {ZEN_AMBIENCE_LIST.map((amb) => {
                  const selected = audio.ambience === amb.id;
                  return (
                    <button
                      key={amb.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={!audio.audioSupported}
                      onClick={() => {
                        setAmbience(amb.id);
                        if (!audio.bgmEnabled) setBgmEnabled(true);
                      }}
                      className={cn(
                        'min-h-[44px] rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-45',
                        selected
                          ? 'border-gold bg-accent/65 font-semibold text-foreground'
                          : 'border-border bg-background/75 text-muted-foreground hover:border-gold hover:text-foreground',
                      )}
                    >
                      <div className="text-[11px] text-foreground">{amb.label}</div>
                      <div className="text-[10px] text-muted-foreground">{amb.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Smooth Volume Slider */}
              <label className="m-0 flex items-center justify-between gap-3 pt-1 text-[11px] text-muted-foreground">
                <span>Âm lượng thiền định ({Math.round(audio.bgmVolume * 100)}%)</span>
                <input
                  type="range"
                  aria-label="Âm lượng nhạc thiền"
                  min={0}
                  max={100}
                  disabled={!audio.audioSupported}
                  value={Math.round(audio.bgmVolume * 100)}
                  onChange={(e) => setBgmVolume(Number(e.target.value) / 100)}
                  className="h-2 w-28 cursor-pointer border-0 bg-transparent p-0 accent-[var(--primary)]"
                />
              </label>

              {/* Sleep Timer (Hẹn giờ tự tắt: 15p / 30p / 60p / Tắt) */}
              <div className="space-y-1.5 border-t border-border/70 pt-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Clock className="size-3 text-gold-soft" aria-hidden="true" />
                    Hẹn giờ tự tắt
                  </span>
                  <span className="text-[10px] text-gold-soft">
                    {audio.sleepTimerMinutes > 0
                      ? remainingMins
                        ? `Còn ~${remainingMins} phút`
                        : `${audio.sleepTimerMinutes} phút khi phát`
                      : 'Không giới hạn'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Chọn hẹn giờ tự tắt nhạc thiền">
                  {SLEEP_TIMER_OPTIONS.map((opt) => {
                    const active = audio.sleepTimerMinutes === opt.minutes;
                    return (
                      <button
                        key={opt.minutes}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSleepTimer(opt.minutes)}
                        className={cn(
                          'min-h-[38px] rounded-lg border text-[11px] font-semibold transition-colors',
                          active
                            ? 'border-gold bg-primary text-primary-foreground shadow-2xs'
                            : 'border-border bg-background text-muted-foreground hover:border-gold hover:text-foreground',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SFX Toggle + Volume */}
            <div className="space-y-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">Âm thanh tương tác</div>
                  <div className="text-[10px] text-muted-foreground">
                    Gõ ngọc, chuông đồng lập lá số, khánh thanh
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  onClick={() => setSfxEnabled(!audio.sfxEnabled)}
                  className={cn(
                    'min-h-[44px] rounded-lg px-3.5 text-[11px] font-bold transition-colors disabled:opacity-45',
                    audio.sfxEnabled
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground',
                  )}
                >
                  {audio.sfxEnabled ? 'Bật' : 'Tắt'}
                </button>
              </div>
              <label className="m-0 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                <span>Âm lượng tương tác ({Math.round(audio.sfxVolume * 100)}%)</span>
                <input
                  type="range"
                  aria-label="Âm lượng âm thanh tương tác"
                  min={0}
                  max={100}
                  disabled={!audio.audioSupported}
                  value={Math.round(audio.sfxVolume * 100)}
                  onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
                  className="h-2 w-28 cursor-pointer border-0 bg-transparent p-0 accent-[var(--gold)]"
                />
              </label>
            </div>

            {/* Visual Effects Toggle */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center gap-2">
                <SunMedium className="size-4 text-gold" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-foreground">Hiệu ứng ánh kim</div>
                  <div className="text-[10px] text-muted-foreground">
                    Bụi vàng kim nhẹ và chuyển cảnh mượt
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleEffects();
                  playSfx('click');
                }}
                className={cn(
                  'min-h-[44px] rounded-lg px-3.5 text-[11px] font-bold transition-colors',
                  effectsEnabled
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-background text-muted-foreground',
                )}
              >
                {effectsEnabled ? 'Bật' : 'Tắt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SoundControlBar;
