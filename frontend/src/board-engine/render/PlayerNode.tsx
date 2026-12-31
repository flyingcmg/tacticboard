import { Circle, Group, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { Point } from '../geometry/viewport';
import type { Player } from '../model/types';

interface Props {
  player: Player;
  position: Point; // 화면 좌표
  radius: number;
  selected: boolean;
  draggable: boolean;
  dragBound: (pos: Point) => Point;
  onSelect: () => void;
  onDragEnd: (screen: Point) => void;
}

function textColor(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 150 ? '#14263a' : '#ffffff';
}

export function PlayerNode({ player, position, radius, selected, draggable, dragBound, onSelect, onDragEnd }: Props) {
  const handleEnd = (e: KonvaEventObject<DragEvent>) => onDragEnd({ x: e.target.x(), y: e.target.y() });
  return (
    <Group x={position.x} y={position.y} draggable={draggable} dragBoundFunc={dragBound}
      onPointerClick={onSelect} onDragStart={onSelect} onDragEnd={handleEnd}>
      {selected && <Circle radius={radius + 5} stroke="#ffffff" strokeWidth={2} dash={[4, 3]} />}
      <Circle radius={radius} fill={player.color} stroke="#14263a" strokeWidth={2} hitStrokeWidth={12} />
      <Text text={String(player.number)} fontSize={radius * 1.0} fontStyle="bold" fill={textColor(player.color)}
        width={radius * 2} height={radius * 2} offsetX={radius} offsetY={radius} align="center" verticalAlign="middle" listening={false} />
      {player.name && (
        <Text text={player.name} fontSize={12} fill="#ffffff" width={120} offsetX={60} y={radius + 4} align="center" listening={false} />
      )}
    </Group>
  );
}
