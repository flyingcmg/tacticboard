import { create } from 'zustand';
import { DEFAULT_VIEW, type ViewState } from '../../board-engine/geometry/viewport';

export const TOOLS = [
  { id: 'select', label: '선택', icon: '↖' },
  { id: 'home', label: '공격', icon: '●' },
  { id: 'away', label: '수비', icon: '○' },
  { id: 'ball', label: '공', icon: '⚽' },
  { id: 'move', label: '이동', icon: '→' },
  { id: 'pass', label: '패스', icon: '⇢' },
  { id: 'dribble', label: '드리블', icon: '≈' },
  { id: 'draw', label: '그리기', icon: '✎' },
] as const;

export type ToolId = (typeof TOOLS)[number]['id'];
export type Selection = { kind: 'player'; id: string } | { kind: 'ball' } | { kind: 'path'; id: string } | null;

interface UiState {
  tool: ToolId;
  selection: Selection;
  inspectorOpen: boolean;
  view: ViewState;
  showClips: boolean;
  toggleClips: () => void;
  setTool: (tool: ToolId) => void;
  select: (selection: Selection) => void;
  toggleInspector: () => void;
  setView: (view: ViewState) => void;
  resetView: () => void;
}

export const useUiStore = create<UiState>()((set) => ({
  tool: 'select',
  selection: null,
  inspectorOpen: false,
  view: DEFAULT_VIEW,
  showClips: typeof window === 'undefined' || window.innerWidth >= 640,
  toggleClips: () => set((s) => ({ showClips: !s.showClips })),
  setTool: (tool) => set({ tool }),
  select: (selection) => set({ selection }),
  toggleInspector: () => set((s) => ({ inspectorOpen: !s.inspectorOpen })),
  setView: (view) => set({ view }),
  resetView: () => set({ view: DEFAULT_VIEW }),
}));
