import { applyOperation, type ClipPatch, type Operation, type PathPatch, type PlayerPatch } from './operations';
import type { BoardDocument } from './types';

const NOOP: Operation = { type: 'batch', ops: [] };

/**
 * op를 적용하기 전의 문서(doc)를 보고, 되돌리는 연산을 만든다.
 * Undo/Redo도 일반 연산이라서 실시간 협업에서 그대로 전송할 수 있다.
 * (공을 든 선수 정보 holderId는 STEP 4에서 함께 복원한다.)
 */
export function invertOperation(doc: BoardDocument, op: Operation): Operation {
  switch (op.type) {
    case 'player.add':
      return { type: 'player.remove', id: op.player.id };
    case 'player.update': {
      const t = doc.players[op.id];
      if (!t) return NOOP;
      const prev: PlayerPatch = {};
      for (const k of Object.keys(op.patch) as (keyof PlayerPatch)[]) Object.assign(prev, { [k]: t[k] });
      return { type: 'player.update', id: op.id, patch: prev };
    }
    case 'player.move': {
      const t = doc.players[op.id];
      return t ? { type: 'player.move', id: op.id, position: t.position } : NOOP;
    }
    case 'player.remove': {
      const t = doc.players[op.id];
      return t ? { type: 'player.add', player: t } : NOOP;
    }
    case 'ball.set':
      return doc.ball ? { type: 'ball.set', position: doc.ball.position } : { type: 'ball.remove' };
    case 'ball.remove':
      return doc.ball ? { type: 'ball.set', position: doc.ball.position } : NOOP;
    case 'path.add':
      return { type: 'path.remove', id: op.path.id };
    case 'path.update': {
      const t = doc.paths[op.id];
      if (!t) return NOOP;
      const prev: PathPatch = {};
      for (const k of Object.keys(op.patch) as (keyof PathPatch)[]) Object.assign(prev, { [k]: t[k] });
      return { type: 'path.update', id: op.id, patch: prev };
    }
    case 'path.remove': {
      const t = doc.paths[op.id];
      return t ? { type: 'path.add', path: t } : NOOP;
    }
    case 'clip.add':
      return { type: 'clip.remove', id: op.clip.id };
    case 'clip.update': {
      const t = doc.timeline.clips.find((c) => c.id === op.id);
      if (!t) return NOOP;
      const prev: ClipPatch = {};
      for (const k of Object.keys(op.patch) as (keyof ClipPatch)[]) Object.assign(prev, { [k]: t[k] });
      return { type: 'clip.update', id: op.id, patch: prev };
    }
    case 'clip.remove': {
      const t = doc.timeline.clips.find((c) => c.id === op.id);
      return t ? { type: 'clip.add', clip: t } : NOOP;
    }
    case 'batch': {
      const inverse: Operation[] = [];
      let cur = doc;
      for (const o of op.ops) {
        inverse.unshift(invertOperation(cur, o));
        cur = applyOperation(cur, o);
      }
      return { type: 'batch', ops: inverse };
    }
  }
}
