import { describe, expect, it } from 'vitest';
import { quadControlThrough, quadMid, samplePath, wavy } from './path';

describe('경로 계산', () => {
  it('곡선 표본은 시작점과 끝점에서 정확히 끝난다', () => {
    const pts = samplePath({ x: 0, y: 0 }, [{ type: 'QUAD', control: { x: 0.5, y: 1 }, to: { x: 1, y: 0 } }]);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[pts.length - 1].x).toBeCloseTo(1);
    expect(pts[pts.length - 1].y).toBeCloseTo(0);
  });

  it('가운데 점으로 구한 조절점은 그 점을 다시 지난다', () => {
    const s = { x: 0.1, y: 0.2 }, e = { x: 0.9, y: 0.4 }, mid = { x: 0.5, y: 0.8 };
    const m = quadMid(s, quadControlThrough(s, e, mid), e);
    expect(m.x).toBeCloseTo(mid.x);
    expect(m.y).toBeCloseTo(mid.y);
  });

  it('물결선은 시작과 끝이 원래 선 위에 있다', () => {
    const out = wavy([{ x: 0, y: 0 }, { x: 200, y: 0 }], 5, 20);
    expect(out[0].y).toBeCloseTo(0);
    expect(out[out.length - 1].y).toBeCloseTo(0);
    expect(out.some((p) => Math.abs(p.y) > 3)).toBe(true);
  });
});
