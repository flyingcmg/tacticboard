import { Circle, Group } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { Point } from '../geometry/viewport';

interface Props {
  position: Point;
  radius: number;
  selected: boolean;
  draggable: boolean;
  dragBound: (pos: Point) => Point;
  onSelect: () => void;
  onDragEnd: (screen: Point) => void;
}

export function BallNode({ position, radius, selected, draggable, dragBound, onSelect, onDragEnd }: Props) {
  const handleEnd = (e: KonvaEventObject<DragEvent>) => onDragEnd({ x: e.target.x(), y: e.target.y() });
  return (
    <Group x={position.x} y={position.y} draggable={draggable} dragBoundFunc={dragBound}
      onPointerClick={onSelect} onDragStart={onSelect} onDragEnd={handleEnd}>
      {selected && <Circle radius={radius + 5} stroke="#ffffff" strokeWidth={2} dash={[4, 3]} />}
      <Circle radius={radius} fill="#ffffff" stroke="#14263a" strokeWidth={2} hitStrokeWidth={16} />
    </Group>
  );
}
