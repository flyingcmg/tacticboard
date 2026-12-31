import type { Point, Segment } from '../model/types';

/** 시작점과 구간들을 점 목록으로 펼친다. 곡선은 curveSteps개로 나눈다. */
export function samplePath(start: Point, segments: Segment[], curveSteps = 20): Point[] {
  const out: Point[] = [start];
  let cur = start;
  for (const seg of segments) {
    if (seg.type === 'LINE') {
      out.push(seg.to);
    } else {
      for (let i = 1; i <= curveSteps; i++) {
        const t = i / curveSteps;
        const u = 1 - t;
        out.push({
          x: u * u * cur.x + 2 * u * t * seg.control.x + t * t * seg.to.x,
          y: u * u * cur.y + 2 * u * t * seg.control.y + t * t * seg.to.y,
        });
      }
    }
    cur = seg.to;
  }
  return out;
}

/** 곡선의 한가운데(t=0.5) 점 */
export const quadMid = (s: Point, c: Point, e: Point): Point => ({
  x: 0.25 * s.x + 0.5 * c.x + 0.25 * e.x,
  y: 0.25 * s.y + 0.5 * c.y + 0.25 * e.y,
});

/** 가운데 점(mid)을 지나는 곡선의 조절점 */
export const quadControlThrough = (s: Point, e: Point, mid: Point): Point => ({
  x: 2 * mid.x - (s.x + e.x) / 2,
  y: 2 * mid.y - (s.y + e.y) / 2,
});

export function polylineLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}

/** 드리블 표시용 물결선. 시작과 끝은 원래 선 위에 오도록 진폭을 줄인다. */
export function wavy(points: Point[], amplitude: number, wavelength: number): Point[] {
  const total = polylineLength(points);
  if (points.length < 2 || total < wavelength) return points;
  const step = wavelength / 8;
  const n = Math.max(2, Math.round(total / step));
  const out: Point[] = [];
  let seg = 1;
  let segStart = 0;
  for (let i = 0; i <= n; i++) {
    const d = (total * i) / n;
    while (seg < points.length - 1 && segStart + Math.hypot(points[seg].x - points[seg - 1].x, points[seg].y - points[seg - 1].y) < d) {
      segStart += Math.hypot(points[seg].x - points[seg - 1].x, points[seg].y - points[seg - 1].y);
      seg++;
    }
    const a = points[seg - 1];
    const b = points[seg];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const t = Math.min(1, Math.max(0, (d - segStart) / len));
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const taper = Math.min(1, d / (wavelength / 2), (total - d) / (wavelength / 2));
    const off = amplitude * taper * Math.sin((2 * Math.PI * d) / wavelength);
    out.push({ x: x + (-(b.y - a.y) / len) * off, y: y + ((b.x - a.x) / len) * off });
  }
  return out;
}

/** 점 목록의 진행률 f(0~1) 위치. 길이는 실제 미터로 재서 속도가 일정하다. */
export function pointAlong(points: Point[], f: number, size: { lengthM: number; widthM: number }): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (f <= 0 || points.length === 1) return points[0];
  if (f >= 1) return points[points.length - 1];
  const len = (a: Point, b: Point) => Math.hypot((b.x - a.x) * size.lengthM, (b.y - a.y) * size.widthM);
  let total = 0;
  for (let i = 1; i < points.length; i++) total += len(points[i - 1], points[i]);
  if (total === 0) return points[0];
  let target = f * total;
  for (let i = 1; i < points.length; i++) {
    const d = len(points[i - 1], points[i]);
    if (target <= d && d > 0) {
      const t = target / d;
      return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t };
    }
    target -= d;
  }
  return points[points.length - 1];
}
