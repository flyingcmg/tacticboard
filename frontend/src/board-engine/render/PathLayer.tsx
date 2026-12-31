import { Arrow, Circle, Layer, Line } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { quadControlThrough, quadMid, samplePath, wavy } from '../geometry/path';
import { clampPoint, toNormalized, toScreen, type Point, type Viewport } from '../geometry/viewport';
import { PATH_COLOR } from '../model/defaults';
import type { BoardDocument, BoardPath } from '../model/types';
import type { Selection } from '../../features/board/uiStore';

export interface Draft { id: string; control: Point }
export interface Preview { kind: BoardPath['kind']; points: Point[] }

interface Props {
  doc: BoardDocument;
  v: Viewport;
  selection: Selection;
  draft: Draft | null;
  preview: Preview | null;
  locked: boolean;
  onSelect: (id: string) => void;
  onHandleDrag: (id: string, control: Point) => void;
  onHandleEnd: (id: string, control: Point) => void;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function flatScreenPoints(kind: BoardPath['kind'], normalized: Point[], v: Viewport): number[] {
  let pts = normalized.map((p) => toScreen(p, v));
  if (kind === 'DRIBBLE') {
    const amp = clamp(v.scale * 0.35, 3, 6);
    pts = wavy(pts, amp, amp * 4);
  }
  return pts.flatMap((p) => [p.x, p.y]);
}

function Stroke({ kind, points, width, underlay, onClick }: {
  kind: BoardPath['kind']; points: number[]; width: number; underlay?: boolean; onClick?: () => void;
}) {
  const color = underlay ? 'rgba(255,255,255,0.35)' : PATH_COLOR[kind];
  const w = underlay ? width + 7 : width;
  const common = { points, stroke: color, strokeWidth: w, lineCap: 'round' as const, lineJoin: 'round' as const,
    hitStrokeWidth: underlay ? 0 : 16, listening: !underlay, onPointerClick: onClick };
  if (kind === 'FREE' || underlay) return <Line {...common} />;
  return (
    <Arrow {...common} fill={color} pointerLength={width * 4} pointerWidth={width * 4}
      dash={kind === 'PASS' ? [width * 3, width * 2] : undefined} />
  );
}

export function PathLayer({ doc, v, selection, draft, preview, locked, onSelect, onHandleDrag, onHandleEnd }: Props) {
  const width = clamp(v.scale * 0.25, 2, 4);
  const selectedId = selection?.kind === 'path' ? selection.id : null;

  const segmentsOf = (p: BoardPath) =>
    draft && draft.id === p.id ? [{ type: 'QUAD' as const, control: draft.control, to: p.segments[p.segments.length - 1].to }] : p.segments;

  const selected = selectedId ? doc.paths[selectedId] : undefined;
  const showHandle = !locked && selected && selected.kind !== 'FREE' && selected.segments.length === 1;
  let handle: Point | null = null;
  if (selected && showHandle) {
    const seg = segmentsOf(selected)[0];
    handle = toScreen(seg.type === 'QUAD' ? quadMid(selected.start, seg.control, seg.to) : { x: (selected.start.x + seg.to.x) / 2, y: (selected.start.y + seg.to.y) / 2 }, v);
  }

  const controlFrom = (p: BoardPath, e: KonvaEventObject<DragEvent>) => {
    const mid = clampPoint(toNormalized({ x: e.target.x(), y: e.target.y() }, v));
    return quadControlThrough(p.start, p.segments[p.segments.length - 1].to, mid);
  };

  return (
    <Layer opacity={locked ? 0.45 : 1}>
      {selected && (
        <Stroke kind={selected.kind} width={width} underlay
          points={flatScreenPoints(selected.kind, samplePath(selected.start, segmentsOf(selected)), v)} />
      )}
      {Object.values(doc.paths).map((p) => (
        <Stroke key={`${p.id}-top`} kind={p.kind} width={width} onClick={() => onSelect(p.id)}
          points={flatScreenPoints(p.kind, samplePath(p.start, segmentsOf(p)), v)} />
      ))}
      {preview && preview.points.length > 1 && (
        <Stroke kind={preview.kind} width={width} points={flatScreenPoints(preview.kind, preview.points, v)} />
      )}
      {selected && handle && (
        <Circle name="handle" x={handle.x} y={handle.y} radius={9} fill="#ffffff" stroke="#ff7a2f" strokeWidth={3}
          hitStrokeWidth={18} draggable
          onDragMove={(e) => onHandleDrag(selected.id, controlFrom(selected, e))}
          onDragEnd={(e) => onHandleEnd(selected.id, controlFrom(selected, e))} />
      )}
    </Layer>
  );
}
