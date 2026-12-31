import { clampPoint } from '../geometry/viewport';
import { CLIP_MAX_MS, CLIP_MIN_DURATION_MS, clipConflicts, timelineDuration } from './timeline';
import type { BoardDocument, BoardPath, Clip, Player, Point, Segment, TeamSide } from './types';

export type PlayerPatch = Partial<Pick<Player, 'team' | 'number' | 'name' | 'color'>>;
export type ClipPatch = Partial<Pick<Clip, 'type' | 'startMs' | 'durationMs' | 'easing'>>;
export type PathPatch = Partial<Pick<BoardPath, 'kind' | 'start' | 'segments'>>;

/* 모든 편집은 이 연산을 거친다. 로컬 편집, Undo/Redo, 원격 반영(STEP 6)이 같은 경로를 쓴다. */
export type Operation =
  | { type: 'player.add'; player: Player }
  | { type: 'player.update'; id: string; patch: PlayerPatch }
  | { type: 'player.move'; id: string; position: Point }
  | { type: 'player.remove'; id: string }
  | { type: 'ball.set'; position: Point }
  | { type: 'ball.remove' }
  | { type: 'path.add'; path: BoardPath }
  | { type: 'path.update'; id: string; patch: PathPatch }
  | { type: 'path.remove'; id: string }
  | { type: 'clip.add'; clip: Clip }
  | { type: 'clip.update'; id: string; patch: ClipPatch }
  | { type: 'clip.remove'; id: string }
  | { type: 'batch'; ops: Operation[] };

const COLOR = /^#[0-9a-f]{6}$/i;
const PATH_KINDS: readonly string[] = ['MOVE', 'PASS', 'DRIBBLE', 'FREE'];
const MAX_SEGMENTS = 2000;
const isTeam = (t: unknown): t is TeamSide => t === 'HOME' || t === 'AWAY';
const isFinitePoint = (p: Point | undefined): p is Point => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);

function sanitizePlayerPatch(patch: PlayerPatch): PlayerPatch {
  const out: PlayerPatch = {};
  if (patch.team !== undefined && isTeam(patch.team)) out.team = patch.team;
  if (patch.number !== undefined && Number.isInteger(patch.number) && patch.number >= 1 && patch.number <= 99) out.number = patch.number;
  if (patch.name !== undefined) out.name = String(patch.name).slice(0, 20);
  if (patch.color !== undefined && COLOR.test(patch.color)) out.color = patch.color;
  return out;
}

function cleanSegments(segments: Segment[] | undefined): Segment[] | null {
  if (!Array.isArray(segments) || segments.length < 1 || segments.length > MAX_SEGMENTS) return null;
  const out: Segment[] = [];
  for (const s of segments) {
    if (s.type === 'LINE' && isFinitePoint(s.to)) out.push({ type: 'LINE', to: clampPoint(s.to) });
    else if (s.type === 'QUAD' && isFinitePoint(s.to) && isFinitePoint(s.control)) {
      out.push({ type: 'QUAD', control: clampPoint(s.control), to: clampPoint(s.to) });
    } else return null;
  }
  return out;
}

function sanitizePathPatch(patch: PathPatch): PathPatch {
  const out: PathPatch = {};
  if (patch.kind !== undefined && PATH_KINDS.includes(patch.kind)) out.kind = patch.kind;
  if (patch.start !== undefined && isFinitePoint(patch.start)) out.start = clampPoint(patch.start);
  const segments = cleanSegments(patch.segments);
  if (patch.segments !== undefined && segments) out.segments = segments;
  return out;
}

const CLIP_TYPES: readonly string[] = ['MOVE', 'PASS', 'DRIBBLE'];
const EASINGS: readonly string[] = ['linear', 'easeInOut'];
const isMs = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= CLIP_MAX_MS;

function sanitizeClipPatch(patch: ClipPatch): ClipPatch {
  const out: ClipPatch = {};
  if (patch.type !== undefined && CLIP_TYPES.includes(patch.type)) out.type = patch.type;
  if (patch.startMs !== undefined && isMs(patch.startMs)) out.startMs = patch.startMs;
  if (patch.durationMs !== undefined && isMs(patch.durationMs) && patch.durationMs >= CLIP_MIN_DURATION_MS) out.durationMs = patch.durationMs;
  if (patch.easing !== undefined && EASINGS.includes(patch.easing)) out.easing = patch.easing;
  return out;
}

function withClips(doc: BoardDocument, clips: Clip[]): BoardDocument {
  return { ...doc, timeline: { durationMs: timelineDuration(clips), clips } };
}

const hasKeys = (o: object) => Object.keys(o).length > 0;

/** 순수 함수: 원본 문서를 바꾸지 않고 새 문서를 돌려준다. 잘못된 연산은 문서를 그대로 돌려준다. */
export function applyOperation(doc: BoardDocument, op: Operation): BoardDocument {
  switch (op.type) {
    case 'player.add': {
      if (doc.players[op.player.id] || !isFinitePoint(op.player.position)) return doc;
      const player = { ...op.player, ...sanitizePlayerPatch(op.player), position: clampPoint(op.player.position) };
      return { ...doc, players: { ...doc.players, [player.id]: player } };
    }
    case 'player.update': {
      const target = doc.players[op.id];
      const patch = sanitizePlayerPatch(op.patch);
      if (!target || !hasKeys(patch)) return doc;
      return { ...doc, players: { ...doc.players, [op.id]: { ...target, ...patch } } };
    }
    case 'player.move': {
      const target = doc.players[op.id];
      if (!target || !isFinitePoint(op.position)) return doc;
      return { ...doc, players: { ...doc.players, [op.id]: { ...target, position: clampPoint(op.position) } } };
    }
    case 'player.remove': {
      if (!doc.players[op.id]) return doc;
      const { [op.id]: _removed, ...rest } = doc.players;
      const ball = doc.ball?.holderId === op.id ? { ...doc.ball, holderId: null } : doc.ball;
      return { ...doc, players: rest, ball };
    }
    case 'ball.set':
      if (!isFinitePoint(op.position)) return doc;
      return { ...doc, ball: { position: clampPoint(op.position), holderId: doc.ball?.holderId ?? null } };
    case 'ball.remove':
      return doc.ball ? { ...doc, ball: null } : doc;
    case 'path.add': {
      const p = op.path;
      const segments = cleanSegments(p.segments);
      if (!p.id || doc.paths[p.id] || !PATH_KINDS.includes(p.kind) || !isFinitePoint(p.start) || !segments) return doc;
      const path: BoardPath = { ...p, start: clampPoint(p.start), segments };
      return { ...doc, paths: { ...doc.paths, [path.id]: path } };
    }
    case 'path.update': {
      const target = doc.paths[op.id];
      const patch = sanitizePathPatch(op.patch);
      if (!target || !hasKeys(patch)) return doc;
      return { ...doc, paths: { ...doc.paths, [op.id]: { ...target, ...patch } } };
    }
    case 'path.remove': {
      if (!doc.paths[op.id]) return doc;
      const { [op.id]: _removed, ...rest } = doc.paths;
      return { ...doc, paths: rest };
    }
    case 'clip.add': {
      const c = op.clip;
      const valid = c.id && !doc.timeline.clips.some((o) => o.id === c.id || o.pathId === c.pathId)
        && doc.players[c.actorId] && doc.paths[c.pathId] && CLIP_TYPES.includes(c.type) && EASINGS.includes(c.easing)
        && isMs(c.startMs) && isMs(c.durationMs) && c.durationMs >= CLIP_MIN_DURATION_MS
        && c.startMs + c.durationMs <= CLIP_MAX_MS && !clipConflicts(doc.timeline.clips, c);
      return valid ? withClips(doc, [...doc.timeline.clips, c]) : doc;
    }
    case 'clip.update': {
      const target = doc.timeline.clips.find((c) => c.id === op.id);
      const patch = sanitizeClipPatch(op.patch);
      if (!target || !hasKeys(patch)) return doc;
      const merged = { ...target, ...patch };
      if (merged.startMs + merged.durationMs > CLIP_MAX_MS || clipConflicts(doc.timeline.clips, merged)) return doc;
      return withClips(doc, doc.timeline.clips.map((c) => (c.id === op.id ? merged : c)));
    }
    case 'clip.remove': {
      if (!doc.timeline.clips.some((c) => c.id === op.id)) return doc;
      return withClips(doc, doc.timeline.clips.filter((c) => c.id !== op.id));
    }
    case 'batch':
      return op.ops.reduce(applyOperation, doc);
  }
}
