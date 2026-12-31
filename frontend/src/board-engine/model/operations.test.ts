import { describe, expect, it } from 'vitest';
import { createPlayer, emptyDocument, nextNumber } from './defaults';
import { applyOperation } from './operations';

const withPlayer = () => {
  const doc = emptyDocument();
  const player = createPlayer(doc, 'HOME', 0.5, 0.5);
  return { player, doc: applyOperation(doc, { type: 'player.add', player }) };
};

describe('applyOperation', () => {
  it('선수를 추가해도 원본 문서는 바뀌지 않는다', () => {
    const base = emptyDocument();
    const next = applyOperation(base, { type: 'player.add', player: createPlayer(base, 'HOME', 0.1, 0.1) });
    expect(Object.keys(base.players)).toHaveLength(0);
    expect(Object.keys(next.players)).toHaveLength(1);
  });

  it('이동 좌표는 -0.05~1.05로 제한된다', () => {
    const { player, doc } = withPlayer();
    const moved = applyOperation(doc, { type: 'player.move', id: player.id, position: { x: 9, y: -9 } });
    expect(moved.players[player.id].position).toEqual({ x: 1.05, y: -0.05 });
  });

  it('잘못된 등번호, 색상은 무시하고 이름은 20자로 자른다', () => {
    const { player, doc } = withPlayer();
    const next = applyOperation(doc, {
      type: 'player.update', id: player.id,
      patch: { number: 0, color: 'red', name: 'ㄱ'.repeat(30) },
    });
    const p = next.players[player.id];
    expect(p.number).toBe(player.number);
    expect(p.color).toBe(player.color);
    expect(p.name).toHaveLength(20);
  });

  it('없는 선수나 잘못된 좌표는 문서를 그대로 돌려준다', () => {
    const { player, doc } = withPlayer();
    expect(applyOperation(doc, { type: 'player.move', id: 'none', position: { x: 0, y: 0 } })).toBe(doc);
    expect(applyOperation(doc, { type: 'player.move', id: player.id, position: { x: NaN, y: 0 } })).toBe(doc);
  });

  it('삭제하면 공의 소유자도 해제된다', () => {
    const { player, doc } = withPlayer();
    const held = { ...doc, ball: { position: { x: 0.5, y: 0.5 }, holderId: player.id } };
    expect(applyOperation(held, { type: 'player.remove', id: player.id }).ball?.holderId).toBeNull();
  });

  it('공을 놓고 지울 수 있다', () => {
    const doc = applyOperation(emptyDocument(), { type: 'ball.set', position: { x: 0.5, y: 0.5 } });
    expect(doc.ball?.position).toEqual({ x: 0.5, y: 0.5 });
    expect(applyOperation(doc, { type: 'ball.remove' }).ball).toBeNull();
  });

  it('등번호는 팀 안에서 비어 있는 가장 작은 번호가 된다', () => {
    const { doc } = withPlayer();
    expect(nextNumber(doc, 'HOME')).toBe(2);
    expect(nextNumber(doc, 'AWAY')).toBe(1);
  });
});
