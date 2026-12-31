import { describe, expect, it } from 'vitest';
import { demoDocument } from './defaults';
import { parseDocument } from './schema';

describe('parseDocument', () => {
  it('저장한 문서를 그대로 불러온다', () => {
    const doc = demoDocument();
    const r = parseDocument(JSON.stringify(doc));
    expect(r.ok && r.doc).toEqual(doc);
  });

  it('JSON이 아니거나 형식이 틀리면 오류를 돌려준다', () => {
    expect(parseDocument('not json').ok).toBe(false);
    expect(parseDocument('{"schemaVersion":2}').ok).toBe(false);
  });

  it('허용 범위를 벗어난 좌표는 거부한다', () => {
    const doc = demoDocument();
    const [p] = Object.values(doc.players);
    doc.players[p.id] = { ...p, position: { x: 5, y: 0.5 } };
    expect(parseDocument(JSON.stringify(doc)).ok).toBe(false);
  });

  it('키와 id가 다르면 거부한다', () => {
    const doc = demoDocument();
    const [p] = Object.values(doc.players);
    const text = JSON.stringify(doc).replace(`"${p.id}":{"id":"${p.id}"`, `"other":{"id":"${p.id}"`);
    expect(parseDocument(text).ok).toBe(false);
  });
});
