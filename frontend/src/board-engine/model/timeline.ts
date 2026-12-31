import { polylineLength, samplePath } from '../geometry/path';
import { newId } from './ids';
import type { BoardDocument, BoardPath, Clip } from './types';

export const CLIP_MAX_MS = 600_000;
export const CLIP_MIN_DURATION_MS = 100;
const SPEED_MPS = { MOVE: 5, DRIBBLE: 4, PASS: 15 } as const;

const usesBody = (t: Clip['type']) => t === 'MOVE' || t === 'DRIBBLE';
const usesBall = (t: Clip['type']) => t === 'PASS' || t === 'DRIBBLE';
export const clipEnd = (c: Clip) => c.startMs + c.durationMs;

/** 같은 선수의 몸 움직임끼리, 공 움직임끼리는 시간이 겹칠 수 없다. */
export function clipConflicts(clips: Clip[], c: Clip): boolean {
  return clips.some((o) => {
    if (o.id === c.id) return false;
    const overlap = c.startMs < clipEnd(o) && o.startMs < clipEnd(c);
    if (!overlap) return false;
    return (o.actorId === c.actorId && usesBody(o.type) && usesBody(c.type)) || (usesBall(o.type) && usesBall(c.type));
  });
}

export const timelineDuration = (clips: Clip[]) => clips.reduce((m, c) => Math.max(m, clipEnd(c)), 0);

export function pathLengthM(path: BoardPath, size: { lengthM: number; widthM: number }): number {
  const pts = samplePath(path.start, path.segments).map((p) => ({ x: p.x * size.lengthM, y: p.y * size.widthM }));
  return polylineLength(pts);
}

/** 경로를 그렸을 때 자동으로 만들 클립. 같은 대상의 마지막 동작 바로 뒤에 놓아 겹치지 않게 한다. */
export function defaultClipFor(doc: BoardDocument, path: BoardPath, size: { lengthM: number; widthM: number }): Clip | null {
  if (path.kind === 'FREE' || !path.actorId || !doc.players[path.actorId]) return null;
  const type = path.kind;
  const probe: Clip = { id: newId(), type, actorId: path.actorId, pathId: path.id, startMs: 0, durationMs: 0, easing: 'easeInOut' };
  const last = doc.timeline.clips.reduce((m, o) => {
    const relevant = (o.actorId === probe.actorId && usesBody(o.type) && usesBody(type)) || (usesBall(o.type) && usesBall(type));
    return relevant ? Math.max(m, clipEnd(o)) : m;
  }, 0);
  const seconds = pathLengthM(path, size) / SPEED_MPS[type];
  return { ...probe, startMs: last, durationMs: Math.max(500, Math.round((seconds * 1000) / 100) * 100) };
}
