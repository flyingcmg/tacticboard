import type { BoardDocument, TeamSide } from './types';

export interface TeamOverflow { team: TeamSide; count: number; limit: number }

/** 팀별 인원이 적정 인원을 넘은 경우를 돌려준다. 막지는 않고 안내에만 쓴다. */
export function findOverflows(doc: BoardDocument, limit: number): TeamOverflow[] {
  const counts: Record<TeamSide, number> = { HOME: 0, AWAY: 0 };
  for (const p of Object.values(doc.players)) counts[p.team]++;
  return (['HOME', 'AWAY'] as const)
    .filter((team) => counts[team] > limit)
    .map((team) => ({ team, count: counts[team], limit }));
}
