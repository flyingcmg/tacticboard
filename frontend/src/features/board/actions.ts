import type { Operation } from '../../board-engine/model/operations';
import { useDocumentStore } from './documentStore';
import { useUiStore } from './uiStore';

/** 삭제할 대상에 딸린 클립을 먼저 지우는 묶음 연산을 만든다. (되돌리기 한 번에 함께 복원된다.) */
export function deleteSelection() {
  const { selection, select } = useUiStore.getState();
  const { doc, dispatch } = useDocumentStore.getState();
  if (!selection) return;
  const clips = doc.timeline.clips;
  let ops: Operation[];
  if (selection.kind === 'player') {
    ops = [...clips.filter((c) => c.actorId === selection.id).map((c): Operation => ({ type: 'clip.remove', id: c.id })), { type: 'player.remove', id: selection.id }];
  } else if (selection.kind === 'path') {
    ops = [...clips.filter((c) => c.pathId === selection.id).map((c): Operation => ({ type: 'clip.remove', id: c.id })), { type: 'path.remove', id: selection.id }];
  } else {
    ops = [{ type: 'ball.remove' }];
  }
  dispatch({ type: 'batch', ops });
  select(null);
}
