import { describe, expect, it } from 'vitest';
import { fitViewport, toNormalized, toScreen } from './viewport';

const pitch = { lengthM: 105, widthM: 68 };

describe.each([
  ['가로', { width: 1200, height: 700 }],
  ['세로', { width: 390, height: 700 }],
])('%s 화면', (_name, box) => {
  const v = fitViewport(box, pitch);

  it('좌표를 왕복 변환해도 값이 같다', () => {
    const p = toNormalized(toScreen({ x: 0.2, y: 0.7 }, v), v);
    expect(p.x).toBeCloseTo(0.2);
    expect(p.y).toBeCloseTo(0.7);
  });

  it('선 밖 허용 범위까지 화면 안에 있다', () => {
    for (const c of [{ x: -0.05, y: -0.05 }, { x: 1.05, y: 1.05 }]) {
      const s = toScreen(c, v);
      expect(s.x).toBeGreaterThanOrEqual(-0.001);
      expect(s.x).toBeLessThanOrEqual(box.width + 0.001);
      expect(s.y).toBeGreaterThanOrEqual(-0.001);
      expect(s.y).toBeLessThanOrEqual(box.height + 0.001);
    }
  });
});

import { zoomAt, DEFAULT_VIEW } from './viewport';

describe('확대·축소', () => {
  it('기준점은 확대해도 같은 자리에 있다', () => {
    const box = { width: 1200, height: 700 };
    const c = { x: 300, y: 200 };
    const p = toNormalized(c, fitViewport(box, pitch));
    const view = zoomAt(DEFAULT_VIEW, box, pitch, c, 2);
    const s = toScreen(p, fitViewport(box, pitch, view));
    expect(view.zoom).toBeCloseTo(2);
    expect(s.x).toBeCloseTo(c.x);
    expect(s.y).toBeCloseTo(c.y);
  });

  it('확대 배율은 제한된다', () => {
    const view = zoomAt(DEFAULT_VIEW, { width: 800, height: 600 }, pitch, { x: 0, y: 0 }, 1000);
    expect(view.zoom).toBe(6);
  });
});
