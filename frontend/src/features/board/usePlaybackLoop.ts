import { useEffect } from 'react';
import { useDocumentStore } from './documentStore';
import { usePlaybackStore } from './playbackStore';

/** requestAnimationFrame으로 재생 시각을 진행시킨다. 탭이 숨겨졌다 돌아와도 한 번에 크게 건너뛰지 않는다. */
export function usePlaybackLoop() {
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const s = usePlaybackStore.getState();
      if (!s.playing) return;
      const duration = useDocumentStore.getState().doc.timeline.durationMs;
      const next = s.timeMs + Math.min(now - last, 100) * s.speed;
      last = now;
      if (next >= duration) {
        usePlaybackStore.setState({ timeMs: duration, playing: false });
        return;
      }
      usePlaybackStore.setState({ timeMs: next });
      raf = requestAnimationFrame(tick);
    };
    const unsubscribe = usePlaybackStore.subscribe((state, prev) => {
      if (state.playing && !prev.playing) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    return () => { unsubscribe(); cancelAnimationFrame(raf); };
  }, []);
}
