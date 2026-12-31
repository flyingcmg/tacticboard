import { pointAlong, samplePath } from '../geometry/path';
import { clipEnd } from './timeline';
import type { BoardDocument, Clip, Point } from './types';

export interface Frame { players: Record<string, Point>; ball: Point | null }

const ease = (c: Clip, f: number) => (c.easing === 'easeInOut' ? f * f * (3 - 2 * f) : f);

/**
 * 시각 t(ms)의 모든 선수와 공 위치를 계산하는 순수 함수.
 * 재생, 일시 정지, 타임라인 이동이 모두 이 함수에 t만 바꿔 넣는 방식이다.
 */
export function evaluateAt(doc: BoardDocument, t: number, size: { lengthM: number; widthM: number }): Frame {
  const clips = [...doc.timeline.clips].filter((c) => doc.paths[c.pathId] && doc.players[c.actorId]).sort((a, b) => a.startMs - b.startMs);
  const where = (c: Clip): Point => {
    const path = doc.paths[c.pathId];
    const f = Math.min(1, Math.max(0, (t - c.startMs) / c.durationMs));
    return pointAlong(samplePath(path.start, path.segments), ease(c, f), size);
  };

  const players: Record<string, Point> = {};
  for (const p of Object.values(doc.players)) {
    let pos = p.position;
    for (const c of clips) {
      if (c.actorId !== p.id || c.type === 'PASS') continue;
      if (t < c.startMs) break;
      pos = where(c);
      if (t < clipEnd(c)) break;
    }
    players[p.id] = pos;
  }

  let ball: Point | null = doc.ball ? doc.ball.position : null;
  if (ball) {
    for (const c of clips) {
      if (c.type === 'MOVE') continue;
      if (t < c.startMs) break;
      ball = where(c);
      if (t < clipEnd(c)) break;
    }
  }
  return { players, ball };
}
