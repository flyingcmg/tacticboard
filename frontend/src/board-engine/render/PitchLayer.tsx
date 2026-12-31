import { Layer, Line, Rect } from 'react-konva';
import { metersToScreen, type Viewport } from '../geometry/viewport';
import { expandMarking } from '../pitch/markings';
import type { PitchConfig } from '../pitch/types';

const GRASS = '#2f7d4a';
const CHALK = '#eef5ee';

export function PitchLayer({ pitch, viewport: v }: { pitch: PitchConfig; viewport: Viewport }) {
  const a = metersToScreen(0, 0, v);
  const b = metersToScreen(pitch.lengthM, pitch.widthM, v);
  const strokeWidth = Math.max(1.5, v.scale * 0.15);

  return (
    <Layer listening={false}>
      <Rect x={Math.min(a.x, b.x)} y={Math.min(a.y, b.y)} width={Math.abs(b.x - a.x)} height={Math.abs(b.y - a.y)} fill={GRASS} />
      {pitch.markings.map((m, i) => {
        const poly = expandMarking(m);
        const points = poly.points.flatMap(([X, Y]) => {
          const s = metersToScreen(X, Y, v);
          return [s.x, s.y];
        });
        return (
          <Line key={i} points={points} closed={poly.closed} stroke={CHALK} strokeWidth={strokeWidth}
            fill={poly.fill ? CHALK : undefined} lineJoin="round" />
        );
      })}
    </Layer>
  );
}
