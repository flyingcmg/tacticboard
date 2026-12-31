import { create } from 'zustand';

export const SPEEDS = [0.5, 1, 1.5, 2] as const;

interface PlaybackState {
  playing: boolean;
  timeMs: number;
  speed: number;
  play: (durationMs: number) => void;
  pause: () => void;
  restart: (durationMs: number) => void;
  stop: () => void;
  seek: (ms: number) => void;
  setSpeed: (speed: number) => void;
}

export const usePlaybackStore = create<PlaybackState>()((set, get) => ({
  playing: false,
  timeMs: 0,
  speed: 1,
  play: (durationMs) => {
    if (durationMs <= 0) return;
    set({ playing: true, timeMs: get().timeMs >= durationMs ? 0 : get().timeMs });
  },
  pause: () => set({ playing: false }),
  restart: (durationMs) => { if (durationMs > 0) set({ playing: true, timeMs: 0 }); },
  stop: () => set({ playing: false, timeMs: 0 }),
  seek: (ms) => set({ timeMs: Math.max(0, ms) }),
  setSpeed: (speed) => set({ speed }),
}));

/** 재생 중이거나 0초가 아닌 시점을 보고 있으면 편집을 잠근다. */
export const selectLocked = (s: PlaybackState) => s.playing || s.timeMs > 0;
