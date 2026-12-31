export interface Point { x: number; y: number }
export interface Size { width: number; height: number }
export interface PitchSize { lengthM: number; widthM: number }

/** 선 밖 배치 허용 범위: 좌표 -0.05 ~ 1.05 */
export const OUT_MARGIN = 0.05;
export const COORD_MIN = -OUT_MARGIN;
export const COORD_MAX = 1 + OUT_MARGIN;

/** 확대·이동 상태. 화면에서만 쓰이고 저장 좌표에는 영향을 주지 않는다. */
export interface ViewState { zoom: number; panX: number; panY: number }
export const DEFAULT_VIEW: ViewState = { zoom: 1, panX: 0, panY: 0 };
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 6;

export interface Viewport {
  portrait: boolean;
  scale: number; // px per meter
  offsetX: number; // 경기장 좌상단 (px)
  offsetY: number;
  pitch: PitchSize;
}

export function clampPoint(p: Point): Point {
  const c = (n: number) => Math.min(COORD_MAX, Math.max(COORD_MIN, n));
  return { x: c(p.x), y: c(p.y) };
}

export function fitViewport(box: Size, pitch: PitchSize, view: ViewState = DEFAULT_VIEW): Viewport {
  const portrait = box.height > box.width;
  const w = portrait ? pitch.widthM : pitch.lengthM;
  const h = portrait ? pitch.lengthM : pitch.widthM;
  const total = 1 + OUT_MARGIN * 2;
  const scale = Math.min(box.width / (w * total), box.height / (h * total)) * view.zoom;
  return {
    portrait, scale, pitch,
    offsetX: (box.width - w * scale) / 2 + view.panX,
    offsetY: (box.height - h * scale) / 2 + view.panY,
  };
}

/** 화면의 한 점(c)이 제자리에 있도록 k배 확대·축소한다. */
export function zoomAt(view: ViewState, box: Size, pitch: PitchSize, c: Point, k: number): ViewState {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * k));
  const kk = zoom / view.zoom;
  const v0 = fitViewport(box, pitch, view);
  const w = v0.portrait ? pitch.widthM : pitch.lengthM;
  const h = v0.portrait ? pitch.lengthM : pitch.widthM;
  const scale = v0.scale * kk;
  const offX = c.x - (c.x - v0.offsetX) * kk;
  const offY = c.y - (c.y - v0.offsetY) * kk;
  return { zoom, panX: offX - (box.width - w * scale) / 2, panY: offY - (box.height - h * scale) / 2 };
}

/** 경기장 미터 좌표(길이 방향 X, 너비 방향 Y) -> 화면 픽셀 */
export function metersToScreen(X: number, Y: number, v: Viewport): Point {
  return v.portrait
    ? { x: v.offsetX + Y * v.scale, y: v.offsetY + (v.pitch.lengthM - X) * v.scale }
    : { x: v.offsetX + X * v.scale, y: v.offsetY + Y * v.scale };
}

export function toScreen(p: Point, v: Viewport): Point {
  return metersToScreen(p.x * v.pitch.lengthM, p.y * v.pitch.widthM, v);
}

export function toNormalized(s: Point, v: Viewport): Point {
  const a = (s.x - v.offsetX) / v.scale;
  const b = (s.y - v.offsetY) / v.scale;
  return v.portrait
    ? { x: (v.pitch.lengthM - b) / v.pitch.lengthM, y: a / v.pitch.widthM }
    : { x: a / v.pitch.lengthM, y: b / v.pitch.widthM };
}

/** 선수가 움직일 수 있는 화면 영역 (선 밖 허용 범위 포함) */
export function screenBounds(v: Viewport) {
  const a = toScreen({ x: COORD_MIN, y: COORD_MIN }, v);
  const b = toScreen({ x: COORD_MAX, y: COORD_MAX }, v);
  return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y) };
}
