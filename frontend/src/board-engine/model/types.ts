import type { Point } from '../geometry/viewport';
export type { Point };

export type TeamSide = 'HOME' | 'AWAY'; // HOME=공격팀, AWAY=수비팀

export interface Player {
  id: string;
  team: TeamSide;
  number: number;
  name: string;
  color: string;
  position: Point;
}

export interface Ball { position: Point; holderId: string | null }

/* 경로·타임라인은 3-B, STEP 4에서 사용한다. 저장 형식을 미리 맞춰 둔다. */
export type Segment = { type: 'LINE'; to: Point } | { type: 'QUAD'; control: Point; to: Point };

export interface BoardPath {
  id: string;
  kind: 'MOVE' | 'PASS' | 'DRIBBLE' | 'FREE';
  start: Point;
  segments: Segment[];
  actorId?: string;
  receiverId?: string;
}

export interface Clip {
  id: string;
  type: 'MOVE' | 'PASS' | 'DRIBBLE';
  actorId: string;
  receiverId?: string;
  pathId: string;
  startMs: number;
  durationMs: number;
  easing: 'linear' | 'easeInOut';
}

export interface BoardDocument {
  schemaVersion: 1;
  pitchId: string;
  players: Record<string, Player>;
  ball: Ball | null;
  paths: Record<string, BoardPath>;
  timeline: { durationMs: number; clips: Clip[] };
}
