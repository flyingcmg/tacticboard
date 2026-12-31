import type { Marking } from './types';

export interface Polyline { points: [number, number][]; closed: boolean; fill: boolean }

const rad = (deg: number) => (deg * Math.PI) / 180;

function arcPoints(cx: number, cy: number, r: number, fromDeg: number, toDeg: number, stepDeg: number): [number, number][] {
  const steps = Math.max(2, Math.ceil(Math.abs(toDeg - fromDeg) / stepDeg));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = rad(fromDeg + ((toDeg - fromDeg) * i) / steps);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/** 도형을 다각선으로 펼친다. 화면 회전과 상관없이 같은 방식으로 그릴 수 있다. */
export function expandMarking(m: Marking): Polyline {
  switch (m.kind) {
    case 'line':
      return { points: m.points, closed: false, fill: false };
    case 'rect':
      return { points: [[m.x, m.y], [m.x + m.w, m.y], [m.x + m.w, m.y + m.h], [m.x, m.y + m.h]], closed: true, fill: false };
    case 'circle':
      return { points: arcPoints(m.cx, m.cy, m.r, 0, 360, 5).slice(0, -1), closed: true, fill: false };
    case 'arc':
      return { points: arcPoints(m.cx, m.cy, m.r, m.fromDeg, m.toDeg, 3), closed: false, fill: false };
    case 'spot':
      return { points: arcPoints(m.cx, m.cy, 0.25, 0, 360, 30).slice(0, -1), closed: true, fill: true };
  }
}
