import { describe, expect, it } from 'vitest';
import { emptyDocument } from './defaults';
import { evaluateAt } from './evaluate';
import { applyOperation, type Operation } from './operations';
import { clipConflicts, defaultClipFor } from './timeline';
import type { BoardDocument, BoardPath, Clip, Player } from './types';

const size = { lengthM: 100, widthM: 100 };
const player = (id: string, x: number, y: number): Player => ({ id, team: 'HOME', number: 1, name: '', color: '#ff7a2f', position: { x, y } });
const line = (id: string, kind: BoardPath['kind'], from: [number, number], to: [number, number], actorId: string): BoardPath =>
  ({ id, kind, start: { x: from[0], y: from[1] }, segments: [{ type: 'LINE', to: { x: to[0], y: to[1] } }], actorId });
const clip = (id: string, type: Clip['type'], actorId: string, pathId: string, startMs: number, durationMs: number): Clip =>
  ({ id, type, actorId, pathId, startMs, durationMs, easing: 'linear' });

function build(ops: Operation[]): BoardDocument {
  return ops.reduce(applyOperation, { ...emptyDocument(), ball: { position: { x: 0.1, y: 0.1 }, holderId: null } });
}

const doc = build([
  { type: 'player.add', player: player('a', 0.1, 0.1) },
  { type: 'player.add', player: player('b', 0.5, 0.5) },
  { type: 'path.add', path: line('pa', 'MOVE', [0.1, 0.1], [0.3, 0.1], 'a') },
  { type: 'path.add', path: line('pb', 'MOVE', [0.5, 0.5], [0.5, 0.9], 'b') },
  { type: 'path.add', path: line('pp', 'PASS', [0.3, 0.1], [0.5, 0.5], 'a') },
  { type: 'clip.add', clip: clip('ca', 'MOVE', 'a', 'pa', 0, 1000) },
  { type: 'clip.add', clip: clip('cb', 'MOVE', 'b', 'pb', 0, 2000) },
  { type: 'clip.add', clip: clip('cp', 'PASS', 'a', 'pp', 1000, 1000) },
]);

describe('evaluateAt', () => {
  it('시작 전에는 처음 위치, 끝난 뒤에는 경로 끝에 있다', () => {
    expect(evaluateAt(doc, 0, size).players.a).toEqual({ x: 0.1, y: 0.1 });
    expect(evaluateAt(doc, 5000, size).players.a).toEqual({ x: 0.3, y: 0.1 });
  });

  it('여러 선수가 동시에 움직인다', () => {
    const f = evaluateAt(doc, 500, size);
    expect(f.players.a.x).toBeCloseTo(0.2);
    expect(f.players.b.y).toBeCloseTo(0.6);
  });

  it('공은 패스 시간 동안 이동하고 끝나면 도착점에 머문다', () => {
    expect(evaluateAt(doc, 500, size).ball).toEqual({ x: 0.1, y: 0.1 });
    expect(evaluateAt(doc, 1500, size).ball?.x).toBeCloseTo(0.4);
    expect(evaluateAt(doc, 9000, size).ball).toEqual({ x: 0.5, y: 0.5 });
  });
});

describe('타임라인 규칙', () => {
  it('같은 선수의 겹치는 이동 클립은 거부된다', () => {
    const next = applyOperation(doc, { type: 'clip.add', clip: clip('x', 'MOVE', 'a', 'pa2', 500, 1000) });
    expect(next).toBe(doc);
    expect(clipConflicts(doc.timeline.clips, clip('y', 'MOVE', 'a', 'p', 500, 1000))).toBe(true);
    expect(clipConflicts(doc.timeline.clips, clip('y', 'MOVE', 'a', 'p', 1000, 500))).toBe(false);
  });

  it('길이는 클립 끝 시각으로 자동 계산된다', () => {
    expect(doc.timeline.durationMs).toBe(2000);
    const moved = applyOperation(doc, { type: 'clip.update', id: 'cb', patch: { durationMs: 4000 } });
    expect(moved.timeline.durationMs).toBe(4000);
  });

  it('클립이 겹치지 않는 기본 시작 시각을 잡는다', () => {
    const path = line('pa3', 'MOVE', [0.3, 0.1], [0.6, 0.1], 'a');
    const c = defaultClipFor(doc, path, size);
    expect(c?.startMs).toBe(1000);
    expect(c && clipConflicts(doc.timeline.clips, c)).toBe(false);
  });
});
