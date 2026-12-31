import { useMemo } from 'react';
import { Layer } from 'react-konva';
import { usePlaybackStore } from '../../features/board/playbackStore';
import type { Selection } from '../../features/board/uiStore';
import { toNormalized, toScreen, type Point, type Viewport } from '../geometry/viewport';
import { evaluateAt } from '../model/evaluate';
import type { Operation } from '../model/operations';
import type { BoardDocument } from '../model/types';
import { BallNode } from './BallNode';
import { PlayerNode } from './PlayerNode';

interface Props {
  doc: BoardDocument;
  v: Viewport;
  selection: Selection;
  draggable: boolean;
  playerRadius: number;
  ballRadius: number;
  dragBound: (pos: Point) => Point;
  select: (s: Selection) => void;
  dispatch: (op: Operation) => void;
}

/** 시각(timeMs)이 바뀔 때 이 레이어만 다시 그린다. */
export function ObjectsLayer({ doc, v, selection, draggable, playerRadius, ballRadius, dragBound, select, dispatch }: Props) {
  const timeMs = usePlaybackStore((s) => s.timeMs);
  const frame = useMemo(() => (timeMs > 0 ? evaluateAt(doc, timeMs, v.pitch) : null), [doc, timeMs, v.pitch]);

  return (
    <Layer>
      {Object.values(doc.players).map((player) => (
        <PlayerNode key={player.id} player={player} position={toScreen(frame?.players[player.id] ?? player.position, v)}
          radius={playerRadius} selected={selection?.kind === 'player' && selection.id === player.id}
          draggable={draggable} dragBound={dragBound}
          onSelect={() => select({ kind: 'player', id: player.id })}
          onDragEnd={(s) => dispatch({ type: 'player.move', id: player.id, position: toNormalized(s, v) })} />
      ))}
      {doc.ball && (
        <BallNode position={toScreen(frame?.ball ?? doc.ball.position, v)} radius={ballRadius}
          selected={selection?.kind === 'ball'} draggable={draggable} dragBound={dragBound}
          onSelect={() => select({ kind: 'ball' })}
          onDragEnd={(s) => dispatch({ type: 'ball.set', position: toNormalized(s, v) })} />
      )}
    </Layer>
  );
}
