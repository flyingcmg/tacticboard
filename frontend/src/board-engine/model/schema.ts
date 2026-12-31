import { z } from 'zod';
import { COORD_MAX, COORD_MIN } from '../geometry/viewport';
import type { BoardDocument } from './types';

const id = z.string().min(1).max(64);
const coord = z.number().min(COORD_MIN).max(COORD_MAX);
const point = z.object({ x: coord, y: coord });

const player = z.object({
  id, team: z.enum(['HOME', 'AWAY']), number: z.number().int().min(1).max(99),
  name: z.string().max(20), color: z.string().regex(/^#[0-9a-f]{6}$/i), position: point,
});
const segment = z.discriminatedUnion('type', [
  z.object({ type: z.literal('LINE'), to: point }),
  z.object({ type: z.literal('QUAD'), control: point, to: point }),
]);
const path = z.object({
  id, kind: z.enum(['MOVE', 'PASS', 'DRIBBLE', 'FREE']), start: point,
  segments: z.array(segment).min(1).max(2000), actorId: id.optional(), receiverId: id.optional(),
});
const clip = z.object({
  id, type: z.enum(['MOVE', 'PASS', 'DRIBBLE']), actorId: id, receiverId: id.optional(), pathId: id,
  startMs: z.number().int().min(0), durationMs: z.number().int().min(1), easing: z.enum(['linear', 'easeInOut']),
});
const documentSchema = z.object({
  schemaVersion: z.literal(1),
  pitchId: z.string().min(1).max(64),
  players: z.record(z.string(), player),
  ball: z.object({ position: point, holderId: z.string().nullable() }).nullable(),
  paths: z.record(z.string(), path),
  timeline: z.object({ durationMs: z.number().int().min(0), clips: z.array(clip).max(500) }),
});

export type ParseResult = { ok: true; doc: BoardDocument } | { ok: false; error: string };

export function parseDocument(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON 형식의 파일이 아닙니다.' };
  }
  const result = documentSchema.safeParse(json);
  if (!result.success) {
    const where = result.error.issues[0]?.path.join('.') || '최상위';
    return { ok: false, error: `전술판 파일 형식이 올바르지 않습니다. (${where})` };
  }
  const doc = result.data as BoardDocument;
  const players = Object.entries(doc.players);
  const paths = Object.entries(doc.paths);
  if (players.length > 200 || paths.length > 500) return { ok: false, error: '선수 또는 경로가 너무 많습니다.' };
  if (players.some(([k, p]) => k !== p.id) || paths.some(([k, p]) => k !== p.id)) {
    return { ok: false, error: '전술판 파일의 식별자가 일치하지 않습니다.' };
  }
  return { ok: true, doc };
}
