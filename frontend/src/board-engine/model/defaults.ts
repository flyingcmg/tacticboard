import { newId } from './ids';
import type { BoardDocument, Player, TeamSide } from './types';

export const TEAM_COLORS: Record<TeamSide, string> = { HOME: '#ff7a2f', AWAY: '#4aa3ff' };
export const SWATCHES = ['#ff7a2f', '#ffd23f', '#e84855', '#4aa3ff', '#ffffff', '#1b1b1b'];
export const TEAM_LABEL: Record<TeamSide, string> = { HOME: '공격', AWAY: '수비' };

export function emptyDocument(pitchId = 'FULL_11'): BoardDocument {
  return { schemaVersion: 1, pitchId, players: {}, ball: null, paths: {}, timeline: { durationMs: 0, clips: [] } };
}

/** 팀 안에서 아직 쓰지 않은 가장 작은 등번호 */
export function nextNumber(doc: BoardDocument, team: TeamSide): number {
  const used = new Set(Object.values(doc.players).filter((p) => p.team === team).map((p) => p.number));
  let n = 1;
  while (used.has(n) && n < 99) n++;
  return n;
}

export function createPlayer(doc: BoardDocument, team: TeamSide, x: number, y: number): Player {
  return { id: newId(), team, number: nextNumber(doc, team), name: '', color: TEAM_COLORS[team], position: { x, y } };
}

/** 처음 화면에서 바로 드래그해 볼 수 있는 예시 배치 */
export function demoDocument(): BoardDocument {
  let doc = emptyDocument();
  const add = (team: TeamSide, x: number, y: number) => {
    const p = createPlayer(doc, team, x, y);
    doc = { ...doc, players: { ...doc.players, [p.id]: p } };
  };
  add('HOME', 0.4, 0.3); add('HOME', 0.45, 0.5); add('HOME', 0.4, 0.7);
  add('AWAY', 0.6, 0.35); add('AWAY', 0.6, 0.65);
  return { ...doc, ball: { position: { x: 0.5, y: 0.5 }, holderId: null } };
}

export const PATH_LABEL = { MOVE: '이동', PASS: '패스', DRIBBLE: '드리블', FREE: '그리기' } as const;
export const PATH_COLOR = { MOVE: '#ffffff', PASS: '#ffd23f', DRIBBLE: '#7be0ff', FREE: '#ff6b81' } as const;
