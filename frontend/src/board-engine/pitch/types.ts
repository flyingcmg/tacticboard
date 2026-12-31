/** 모든 값은 미터. 원점은 경기장 좌상단, x는 길이 방향, y는 너비 방향. */
export type Marking =
  | { kind: 'line'; points: [number, number][] }
  | { kind: 'rect'; x: number; y: number; w: number; h: number }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'arc'; cx: number; cy: number; r: number; fromDeg: number; toDeg: number }
  | { kind: 'spot'; cx: number; cy: number };

export interface PitchConfig {
  id: string;
  name: string;
  lengthM: number;
  widthM: number;
  /** 팀당 적정 인원. 넘으면 안내만 보여주고 추가는 막지 않는다. */
  playersPerTeam: number;
  markings: Marking[];
}
