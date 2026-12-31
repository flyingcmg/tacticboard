import type { Marking, PitchConfig } from './types';

const L = 105;
const W = 68;
const CY = W / 2;
const PEN = { depth: 16.5, width: 40.32, spotDist: 11, arcR: 9.15 };
const GOAL_AREA = { depth: 5.5, width: 18.32 };
const GOAL = { width: 7.32, depth: 2 };
const arcHalfAngle = (Math.acos((PEN.depth - PEN.spotDist) / PEN.arcR) * 180) / Math.PI;

const side = (left: boolean): Marking[] => {
  const x0 = left ? 0 : L - PEN.depth;
  const gx0 = left ? 0 : L - GOAL_AREA.depth;
  const spotX = left ? PEN.spotDist : L - PEN.spotDist;
  const base = left ? 0 : 180;
  return [
    { kind: 'rect', x: x0, y: CY - PEN.width / 2, w: PEN.depth, h: PEN.width },
    { kind: 'rect', x: gx0, y: CY - GOAL_AREA.width / 2, w: GOAL_AREA.depth, h: GOAL_AREA.width },
    { kind: 'spot', cx: spotX, cy: CY },
    { kind: 'arc', cx: spotX, cy: CY, r: PEN.arcR, fromDeg: base - arcHalfAngle, toDeg: base + arcHalfAngle },
    { kind: 'rect', x: left ? -GOAL.depth : L, y: CY - GOAL.width / 2, w: GOAL.depth, h: GOAL.width },
  ];
};

export const FULL_11: PitchConfig = {
  id: 'FULL_11',
  name: '11인제 전체',
  lengthM: L,
  widthM: W,
  playersPerTeam: 11,
  markings: [
    { kind: 'rect', x: 0, y: 0, w: L, h: W },
    { kind: 'line', points: [[L / 2, 0], [L / 2, W]] },
    { kind: 'circle', cx: L / 2, cy: CY, r: 9.15 },
    { kind: 'spot', cx: L / 2, cy: CY },
    ...side(true),
    ...side(false),
    { kind: 'arc', cx: 0, cy: 0, r: 1, fromDeg: 0, toDeg: 90 },
    { kind: 'arc', cx: L, cy: 0, r: 1, fromDeg: 90, toDeg: 180 },
    { kind: 'arc', cx: L, cy: W, r: 1, fromDeg: 180, toDeg: 270 },
    { kind: 'arc', cx: 0, cy: W, r: 1, fromDeg: 270, toDeg: 360 },
  ],
};
