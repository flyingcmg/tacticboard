import { describe, expect, it } from 'vitest';
import { createPlayer, emptyDocument } from './defaults';
import { applyOperation } from './operations';
import { findOverflows } from './rules';

const fill = (n: number, team: 'HOME' | 'AWAY') => {
  let doc = emptyDocument();
  for (let i = 0; i < n; i++) doc = applyOperation(doc, { type: 'player.add', player: createPlayer(doc, team, 0.5, 0.5) });
  return doc;
};

describe('findOverflows', () => {
  it('적정 인원까지는 안내가 없다', () => {
    expect(findOverflows(fill(11, 'HOME'), 11)).toEqual([]);
  });

  it('초과한 팀만 알려주고 추가는 막지 않는다', () => {
    const doc = fill(12, 'HOME');
    expect(Object.keys(doc.players)).toHaveLength(12);
    expect(findOverflows(doc, 11)).toEqual([{ team: 'HOME', count: 12, limit: 11 }]);
  });
});
