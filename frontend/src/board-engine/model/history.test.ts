import { describe, expect, it } from 'vitest';
import { createPlayer, demoDocument } from './defaults';
import { invertOperation } from './history';
import { applyOperation, type Operation } from './operations';
import type { BoardPath } from './types';

const doc = demoDocument();
const [first] = Object.values(doc.players);
const path: BoardPath = { id: 'p1', kind: 'PASS', start: { x: 0.1, y: 0.1 }, segments: [{ type: 'LINE', to: { x: 0.5, y: 0.5 } }] };
const withPath = applyOperation(doc, { type: 'path.add', path });

const cases: [string, typeof doc, Operation][] = [
  ['선수 추가', doc, { type: 'player.add', player: createPlayer(doc, 'AWAY', 0.2, 0.2) }],
  ['선수 수정', doc, { type: 'player.update', id: first.id, patch: { name: '김', number: 9, color: '#e84855' } }],
  ['선수 이동', doc, { type: 'player.move', id: first.id, position: { x: 0.9, y: 0.9 } }],
  ['선수 삭제', doc, { type: 'player.remove', id: first.id }],
  ['공 이동', doc, { type: 'ball.set', position: { x: 0.1, y: 0.1 } }],
  ['공 삭제', doc, { type: 'ball.remove' }],
  ['경로 추가', doc, { type: 'path.add', path }],
  ['경로 수정', withPath, { type: 'path.update', id: 'p1', patch: { kind: 'MOVE', segments: [{ type: 'QUAD', control: { x: 0.3, y: 0.9 }, to: { x: 0.5, y: 0.5 } }] } }],
  ['경로 삭제', withPath, { type: 'path.remove', id: 'p1' }],
  ['묶음', doc, { type: 'batch', ops: [
    { type: 'player.move', id: first.id, position: { x: 0.7, y: 0.7 } },
    { type: 'player.update', id: first.id, patch: { name: 'A' } },
    { type: 'player.remove', id: first.id },
  ] }],
];

describe('invertOperation', () => {
  it.each(cases)('%s: 적용 후 역연산을 적용하면 원래대로 돌아온다', (_name, base, op) => {
    const after = applyOperation(base, op);
    expect(after).not.toEqual(base);
    expect(applyOperation(after, invertOperation(base, op))).toEqual(base);
  });

  it('잘못된 경로 연산은 문서를 바꾸지 않는다', () => {
    expect(applyOperation(doc, { type: 'path.add', path: { ...path, segments: [] } })).toBe(doc);
    expect(applyOperation(withPath, { type: 'path.update', id: 'p1', patch: { kind: 'X' as never } })).toBe(withPath);
  });
});

describe('클립 역연산', () => {
  const withClip = applyOperation(withPath, { type: 'player.update', id: first.id, patch: {} });
  const actorPath: BoardPath = { ...path, id: 'p2', kind: 'MOVE', actorId: first.id };
  const base = applyOperation(withClip, { type: 'path.add', path: actorPath });
  const clip = { id: 'c1', type: 'MOVE' as const, actorId: first.id, pathId: 'p2', startMs: 0, durationMs: 1000, easing: 'linear' as const };
  const withC = applyOperation(base, { type: 'clip.add', clip });
  const cases2: [string, typeof base, Operation][] = [
    ['클립 추가', base, { type: 'clip.add', clip }],
    ['클립 수정', withC, { type: 'clip.update', id: 'c1', patch: { startMs: 500, durationMs: 2000, easing: 'easeInOut' } }],
    ['클립 삭제', withC, { type: 'clip.remove', id: 'c1' }],
    ['경로와 클립 함께 추가', withClip, { type: 'batch', ops: [{ type: 'path.add', path: actorPath }, { type: 'clip.add', clip }] }],
  ];
  it.each(cases2)('%s: 되돌리면 원래대로 돌아온다', (_n, b, op) => {
    const after = applyOperation(b, op);
    expect(after).not.toEqual(b);
    expect(applyOperation(after, invertOperation(b, op))).toEqual(b);
  });
});
