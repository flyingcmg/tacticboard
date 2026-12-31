import { FULL_11 } from './full11';
import type { PitchConfig } from './types';

/* 새 경기장은 설정 파일을 만들고 여기에 한 줄만 추가한다. */
const PITCHES: Record<string, PitchConfig> = {
  [FULL_11.id]: FULL_11,
};

export function getPitch(id: string): PitchConfig {
  return PITCHES[id] ?? FULL_11;
}

export function listPitches(): PitchConfig[] {
  return Object.values(PITCHES);
}
