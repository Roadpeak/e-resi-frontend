'use client';

import { useEffect, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

/** Reels never play past this, whatever was uploaded. */
const MAX_SEC = 45;

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Desktop playback controls for the reel on screen: seek, play, time, sound.
 * It listens to the video itself, so the feed does not re-render as time moves.
 */
export function ReelPlayerBar({ video, start, muted, onToggleMute }: {
  video: HTMLVideoElement | null;
  /** Where the reel's chosen window begins in the file. */
  start: number;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const [state, setState] = useState({ at: 0, length: 0, paused: true });

  useEffect(() => {
    if (!video) return;
    const read = () => {
      const length = Number.isFinite(video.duration) ? Math.min(MAX_SEC, Math.max(0, video.duration - start)) : 0;
      setState({ at: Math.min(length, Math.max(0, video.currentTime - start)), length, paused: video.paused });
    };
    const events = ['timeupdate', 'play', 'pause', 'loadedmetadata', 'durationchange', 'seeked'] as const;
    read();
    events.forEach((e) => video.addEventListener(e, read));
    return () => events.forEach((e) => video.removeEventListener(e, read));
  }, [video, start]);

  const { at, length, paused } = state;
  const button = 'flex h-10 w-10 items-center justify-center rounded-full text-white/85 hover:bg-white/10 hover:text-white';
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 hidden px-3 pb-1.5 lg:block">
      <input
        type="range" min={0} max={length || 1} step={0.1} value={at} disabled={!length}
        aria-label="Seek" aria-valuetext={`${clock(at)} of ${clock(length)}`}
        onChange={(e) => { if (video) video.currentTime = start + Number(e.target.value); }}
        style={{ background: `linear-gradient(to right, #f9ab00 ${length ? (at / length) * 100 : 0}%, rgba(255,255,255,.28) 0)` }}
        className="block h-1 w-full cursor-pointer appearance-none rounded-full outline-none transition-[height] hover:h-1.5 focus-visible:h-1.5 focus-visible:ring-2 focus-visible:ring-white/70 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#f9ab00] [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#f9ab00]"
      />
      <div className="mt-1 flex items-center">
        <button type="button" className={button} aria-label={paused ? 'Play' : 'Pause'}
          onClick={() => { if (!video) return; if (video.paused) void video.play().catch(() => undefined); else video.pause(); }}>
          {paused ? <Play size={19} className="fill-current" /> : <Pause size={19} className="fill-current" />}
        </button>
        <span className="ml-1 text-[14px] tabular-nums text-white/75">{clock(at)} / {clock(length)}</span>
        <button type="button" className={`${button} ml-auto`} aria-label={muted ? 'Unmute' : 'Mute'} onClick={onToggleMute}>
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>
      </div>
    </div>
  );
}
