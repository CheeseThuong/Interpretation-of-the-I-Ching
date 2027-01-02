import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Clock,
  Loader2,
  Music2,
  Pause,
  Play,
  Radio,
  Shuffle,
  SkipBack,
  SkipForward,
  SunMedium,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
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
    setSourceMode,
    nextTrack,
    previousTrack,
    toggleShuffle,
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
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Refresh remaining sleep timer display once every 30s while popover is open and timer is armed
  useEffect(() => {
    if (!open || !audio.sleepTimerEndsAt) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [open, audio.sleepTimerEndsAt]);

  const anySoundOn = audio.audioSupported && (audio.bgmEnabled || audio.sfxEnabled);
  const activeLocalTrack =
    ZEN_AMBIENCE_LIST.find((t) => t.id === audio.ambience) ?? ZEN_AMBIENCE_LIST[0];
  const isYouTubeActive = audio.sourceMode === 'youtube' && audio.activeLayer === 'youtube';
  const displayTrackTitle = isYouTubeActive ? audio.currentTrackTitle : activeLocalTrack.label;
  const remainingMins =
    audio.sleepTimerEndsAt && (audio.isPlaying || audio.youtubeLoading)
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
        title="Nhạc Thiền Tĩnh Tâm Phật Giáo (YouTube Playlist & Thiền Cục Bộ)"
        className={cn(
          'relative inline-flex size-10 items-center justify-center rounded-xl border text-xs font-medium transition-colors',
          audio.isPlaying || audio.youtubeLoading
            ? 'border-gold bg-accent text-foreground shadow-xs'
            : 'border-border bg-card text-foreground hover:border-gold',
        )}
      >
        {audio.youtubeLoading ? (
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        ) : anySoundOn ? (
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
          className="fixed inset-x-3 top-[64px] z-[75] max-h-[82dvh] max-w-[388px] overflow-y-auto rounded-2xl border border-border-gold bg-card p-4 shadow-2xl safe-pb sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[376px]"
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

          <div className="mt-3 space-y-3 text-xs">
            {/* Source Switcher: YouTube Playlist vs Thiền Cục Bộ */}
            <div
              role="tablist"
              aria-label="Chọn nguồn nhạc thiền"
              className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card-soft p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={audio.sourceMode === 'youtube'}
                onClick={() => setSourceMode('youtube')}
                className={cn(
                  'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold transition-colors',
                  audio.sourceMode === 'youtube'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Radio className="size-3.5" aria-hidden="true" />
                <span>YouTube Playlist</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={audio.sourceMode === 'local_synth'}
                onClick={() => setSourceMode('local_synth')}
                className={cn(
                  'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold transition-colors',
                  audio.sourceMode === 'local_synth'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Bell className="size-3.5" aria-hidden="true" />
                <span>Thiền Cục Bộ</span>
              </button>
            </div>

            {/* Main Mini-Player Card */}
            <div className="space-y-2.5 rounded-xl border border-border-gold/70 bg-card-soft/55 p-3">
              {/* Track Title & Status */}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Music2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate" title={displayTrackTitle}>
                    {displayTrackTitle}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">
                  {!audio.audioSupported
                    ? 'Trình duyệt hiện chưa hỗ trợ phát âm thanh'
                    : audio.youtubeLoading
                      ? 'Đang kết nối danh sách nhạc thiền...'
                      : audio.pendingResume
                        ? 'Chạm nút Phát để tiếp tục phát mượt mà'
                        : audio.isPlaying
                          ? remainingMins
                            ? `Đang phát êm dịu · Tự tắt sau ~${remainingMins} phút`
                            : isYouTubeActive
                              ? 'Đang phát từ YouTube Playlist xuyên suốt các trang'
                              : 'Đang phát nhạc thiền cục bộ xuyên suốt các trang'
                          : audio.sourceMode === 'youtube'
                            ? 'Tải lười khi bấm Phát · 0 KB lúc mới mở trang'
                            : '4 không gian thiền tĩnh tâm · Fade-in/out êm ái'}
                </div>
              </div>

              {/* Polite Graceful Fallback Notice */}
              {audio.fallbackNotice && (
                <div className="flex items-start justify-between gap-2 rounded-lg border border-border-gold/80 bg-accent/60 px-2.5 py-1.5 text-[10.5px] leading-snug text-foreground">
                  <span>{audio.fallbackNotice}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSourceMode('youtube');
                      setBgmEnabled(true);
                    }}
                    className="shrink-0 font-bold text-primary underline underline-offset-2"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {/* Transport Controls: Prev · Play/Pause · Next · Shuffle */}
              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  aria-label="Bài trước"
                  title="Bài trước"
                  onClick={() => previousTrack()}
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-gold hover:bg-accent disabled:opacity-45"
                >
                  <SkipBack className="size-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  aria-label={audio.isPlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền'}
                  onClick={() => setBgmEnabled(!audio.bgmEnabled || audio.pendingResume)}
                  className={cn(
                    'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-colors disabled:opacity-45',
                    audio.isPlaying || audio.youtubeLoading
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'border border-border-gold bg-background text-foreground hover:border-gold hover:bg-accent',
                  )}
                >
                  {audio.youtubeLoading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>Đang tải...</span>
                    </>
                  ) : audio.isPlaying ? (
                    <>
                      <Pause className="size-4" aria-hidden="true" />
                      <span>Tạm dừng</span>
                    </>
                  ) : (
                    <>
                      <Play className="size-4" aria-hidden="true" />
                      <span>{audio.pendingResume ? 'Tiếp tục' : 'Phát nhạc'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  aria-label="Bài tiếp theo"
                  title="Bài tiếp theo"
                  onClick={() => nextTrack()}
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-gold hover:bg-accent disabled:opacity-45"
                >
                  <SkipForward className="size-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  aria-label="Trộn bài"
                  aria-pressed={audio.shuffle}
                  title={audio.shuffle ? 'Đang bật trộn bài' : 'Bật trộn bài (Shuffle)'}
                  onClick={() => toggleShuffle()}
                  className={cn(
                    'inline-flex size-11 items-center justify-center rounded-xl border transition-colors disabled:opacity-45',
                    audio.shuffle
                      ? 'border-gold bg-accent text-primary shadow-2xs'
                      : 'border-border bg-background text-muted-foreground hover:border-gold hover:text-foreground',
                  )}
                >
                  <Shuffle className="size-4" aria-hidden="true" />
                </button>
              </div>

              {/* 4 Curated Buddhist Zen Soundscapes (shown when Local Synth is active or selected) */}
              {(audio.sourceMode === 'local_synth' || audio.activeLayer === 'synth') && (
                <div
                  className="grid grid-cols-1 gap-1.5 pt-1"
                  role="radiogroup"
                  aria-label="Chọn bản nhạc thiền Phật giáo cục bộ"
                >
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
                          'min-h-[42px] rounded-lg border px-2.5 py-1.5 text-left transition-colors disabled:opacity-45',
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
              )}

              {/* Smooth Volume Slider (0–100%) */}
              <label className="m-0 flex items-center justify-between gap-3 pt-1 text-[11px] text-muted-foreground">
                <span>Âm lượng nhạc nền ({Math.round(audio.bgmVolume * 100)}%)</span>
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
                <div
                  className="grid grid-cols-4 gap-1.5"
                  role="group"
                  aria-label="Chọn hẹn giờ tự tắt nhạc thiền"
                >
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
                    'min-h-[40px] rounded-lg px-3.5 text-[11px] font-bold transition-colors disabled:opacity-45',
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
                  'min-h-[40px] rounded-lg px-3.5 text-[11px] font-bold transition-colors',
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
