import { describe, expect, it } from 'vitest';
import { FULL_11 } from './full11';
import { expandMarking } from './markings';

describe('경기장 도형', () => {
  it('원의 모든 점이 반지름 거리에 있다', () => {
    const { points, closed } = expandMarking({ kind: 'circle', cx: 52.5, cy: 34, r: 9.15 });
    expect(closed).toBe(true);
    for (const [x, y] of points) expect(Math.hypot(x - 52.5, y - 34)).toBeCloseTo(9.15);
  });

  it('호는 시작과 끝 각도에서 정확히 끝난다', () => {
    const { points } = expandMarking({ kind: 'arc', cx: 0, cy: 0, r: 1, fromDeg: 0, toDeg: 90 });
    expect(points[0][0]).toBeCloseTo(1);
    expect(points[points.length - 1][1]).toBeCloseTo(1);
  });

  it('11인제 경기장은 모든 도형을 그릴 수 있다', () => {
    for (const m of FULL_11.markings) expect(expandMarking(m).points.length).toBeGreaterThan(1);
  });
});
