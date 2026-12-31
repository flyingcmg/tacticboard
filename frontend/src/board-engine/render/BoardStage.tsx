import { useEffect, useMemo, useRef, useState } from 'react';
import { Stage } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { createPlayer } from '../model/defaults';
import { defaultClipFor } from '../model/timeline';
import { selectLocked, usePlaybackStore } from '../../features/board/playbackStore';
import { newId } from '../model/ids';
import type { BoardPath } from '../model/types';
import { useDocumentStore } from '../../features/board/documentStore';
import { useUiStore, type ToolId } from '../../features/board/uiStore';
import { clampPoint, fitViewport, screenBounds, toNormalized, toScreen, zoomAt, type Point, type Size, type ViewState } from '../geometry/viewport';
import { getPitch } from '../pitch/registry';
import { PathLayer, type Draft, type Preview } from './PathLayer';
import { PitchLayer } from './PitchLayer';
import { ObjectsLayer } from './ObjectsLayer';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round4 = (p: Point): Point => ({ x: Math.round(p.x * 1e4) / 1e4, y: Math.round(p.y * 1e4) / 1e4 });
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const DRAW_TOOLS: Partial<Record<ToolId, BoardPath['kind']>> = { move: 'MOVE', pass: 'PASS', dribble: 'DRIBBLE', draw: 'FREE' };

interface Drawing { kind: BoardPath['kind']; points: Point[]; actorId?: string; startScreen: Point }

export function BoardStage() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const doc = useDocumentStore((s) => s.doc);
  const dispatch = useDocumentStore((s) => s.dispatch);
  const { tool, selection, select, view, setView } = useUiStore();
  const locked = usePlaybackStore(selectLocked);
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  const panRef = useRef<{ start: Point; view: ViewState; moved: boolean } | null>(null);
  const didPanRef = useRef(false);
  const pinchRef = useRef<{ dist: number; center: Point } | null>(null);

  const pitch = getPitch(doc.pitchId);
  const v = useMemo(() => fitViewport(size, pitch, view), [size, pitch, view]);
  const bounds = useMemo(() => screenBounds(v), [v]);
  const dragBound = (pos: Point): Point => ({ x: clamp(pos.x, bounds.minX, bounds.maxX), y: clamp(pos.y, bounds.minY, bounds.maxY) });
  const playerRadius = clamp(v.scale * 1.3, 11, 22);
  const ballRadius = clamp(v.scale * 0.7, 7, 12);

  // 이벤트 리스너에서 최신 값을 쓰기 위한 참조
  const latest = useRef({ size, pitch, view });
  latest.current = { size, pitch, view };

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(el);

    const applyZoom = (c: Point, k: number, pan?: Point) => {
      const { size: sz, pitch: pt, view: vw } = latest.current;
      const next = zoomAt(vw, sz, pt, c, k);
      useUiStore.getState().setView({ ...next, panX: next.panX + (pan?.x ?? 0), panY: next.panY + (pan?.y ?? 0) });
    };
    const local = (cx: number, cy: number): Point => {
      const r = el.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top };
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      applyZoom(local(e.clientX, e.clientY), Math.exp(-e.deltaY * 0.0015));
    };
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length !== 2) { pinchRef.current = null; return; }
      const a = local(e.touches[0].clientX, e.touches[0].clientY);
      const b = local(e.touches[1].clientX, e.touches[1].clientY);
      const next = { dist: dist(a, b), center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      const prev = pinchRef.current;
      pinchRef.current = next;
      setDrawing(null); // 두 손가락 동작 중에는 그리기와 화면 이동을 멈춘다
      panRef.current = null;
      if (e.type === 'touchmove' && prev && prev.dist > 0) {
        e.preventDefault();
        applyZoom(next.center, next.dist / prev.dist, { x: next.center.x - prev.center.x, y: next.center.y - prev.center.y });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouch, { passive: false });
    el.addEventListener('touchmove', onTouch, { passive: false });
    el.addEventListener('touchend', onTouch);
    el.addEventListener('touchcancel', onTouch);
    return () => {
      observer.disconnect();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouch);
      el.removeEventListener('touchmove', onTouch);
      el.removeEventListener('touchend', onTouch);
      el.removeEventListener('touchcancel', onTouch);
    };
  }, []);

  const playerAt = (pos: Point) => {
    let best: { id: string; position: Point; d: number } | null = null;
    for (const p of Object.values(doc.players)) {
      const d = dist(toScreen(p.position, v), pos);
      if (d <= playerRadius * 1.5 && (!best || d < best.d)) best = { id: p.id, position: p.position, d };
    }
    return best;
  };

  const handlePointerDown = (e: KonvaEventObject<PointerEvent>) => {
    if (pinchRef.current || e.target.name() === 'handle') return;
    didPanRef.current = false;
    if (locked) { // 재생 모드에서는 화면 이동만 가능
      const st = e.target.getStage();
      const ps = st?.getPointerPosition();
      if (st && ps && e.target === st) panRef.current = { start: ps, view, moved: false };
      return;
    }
    const stage = e.target.getStage();
    const pos = stage?.getPointerPosition();
    if (!stage || !pos) return;
    const kind = DRAW_TOOLS[tool];
    if (kind) {
      const hit = kind === 'FREE' ? null : playerAt(pos);
      const start = hit ? hit.position : round4(clampPoint(toNormalized(pos, v)));
      setDrawing({ kind, points: kind === 'FREE' ? [start] : [start, start], actorId: hit?.id, startScreen: pos });
    } else if (tool === 'select' && e.target === stage) {
      panRef.current = { start: pos, view, moved: false };
    }
  };

  const handlePointerMove = (e: KonvaEventObject<PointerEvent>) => {
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos || pinchRef.current) return;
    if (drawing) {
      const p = round4(clampPoint(toNormalized(pos, v)));
      if (drawing.kind === 'FREE') {
        const last = drawing.points[drawing.points.length - 1];
        if (dist(toScreen(last, v), pos) < 3 || drawing.points.length >= 1500) return;
        setDrawing({ ...drawing, points: [...drawing.points, p] });
      } else {
        setDrawing({ ...drawing, points: [drawing.points[0], p] });
      }
    } else if (panRef.current) {
      const pan = panRef.current;
      const dx = pos.x - pan.start.x;
      const dy = pos.y - pan.start.y;
      if (!pan.moved && Math.hypot(dx, dy) < 5) return;
      pan.moved = true;
      setView({ ...pan.view, panX: pan.view.panX + dx, panY: pan.view.panY + dy });
    }
  };

  const finish = () => {
    if (panRef.current) { didPanRef.current = panRef.current.moved; panRef.current = null; }
    if (!drawing) return;
    const d = drawing;
    setDrawing(null);
    const pts = d.points;
    const endPoint = pts[pts.length - 1];
    if (pts.length < 2 || dist(toScreen(pts[0], v), toScreen(endPoint, v)) < 8) return; // 짧게 누른 것은 무시
    let end = endPoint;
    let receiverId: string | undefined;
    if (d.kind === 'PASS') {
      const receiver = playerAt(toScreen(endPoint, v));
      if (receiver && receiver.id !== d.actorId) { end = receiver.position; receiverId = receiver.id; }
    }
    const path: BoardPath = {
      id: newId(), kind: d.kind, start: pts[0], actorId: d.actorId, receiverId,
      segments: d.kind === 'FREE' ? pts.slice(1).map((to) => ({ type: 'LINE' as const, to })) : [{ type: 'LINE', to: end }],
    };
    const clip = defaultClipFor(doc, path, pitch);
    dispatch(clip ? { type: 'batch', ops: [{ type: 'path.add', path }, { type: 'clip.add', clip }] } : { type: 'path.add', path });
    select({ kind: 'path', id: path.id });
  };

  const handleStageClick = (e: KonvaEventObject<PointerEvent>) => {
    if (didPanRef.current) { didPanRef.current = false; return; }
    if (locked) return;
    const stage = e.target.getStage();
    if (!stage || e.target !== stage) return; // 선수·공·경로를 눌렀을 때는 무시
    const pos = stage.getPointerPosition();
    if (!pos) return;
    const p = toNormalized(pos, v);
    if (tool === 'home' || tool === 'away') {
      const player = createPlayer(doc, tool === 'home' ? 'HOME' : 'AWAY', p.x, p.y);
      dispatch({ type: 'player.add', player });
      select({ kind: 'player', id: player.id });
    } else if (tool === 'ball') {
      dispatch({ type: 'ball.set', position: p });
      select({ kind: 'ball' });
    } else if (tool === 'select') {
      select(null);
    }
  };

  const preview: Preview | null = drawing ? { kind: drawing.kind, points: drawing.points } : null;
  const canDrag = tool === 'select' && !locked;

  return (
    <div ref={boxRef} className="stage-box">
      {size.width > 0 && size.height > 0 && (
        <Stage width={size.width} height={size.height}
          onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}
          onPointerUp={finish} onPointerLeave={finish} onPointerClick={handleStageClick}>
          <PitchLayer pitch={pitch} viewport={v} />
          <PathLayer doc={doc} v={v} selection={selection} draft={draft} preview={preview} locked={locked}
            onSelect={(id) => select({ kind: 'path', id })}
            onHandleDrag={(id, control) => setDraft({ id, control })}
            onHandleEnd={(id, control) => {
              const path = doc.paths[id];
              if (path) dispatch({ type: 'path.update', id, patch: { segments: [{ type: 'QUAD', control, to: path.segments[path.segments.length - 1].to }] } });
              setDraft(null);
            }} />
          <ObjectsLayer doc={doc} v={v} selection={selection} draggable={canDrag} playerRadius={playerRadius}
            ballRadius={ballRadius} dragBound={dragBound} select={select} dispatch={dispatch} />
        </Stage>
      )}
    </div>
  );
}
