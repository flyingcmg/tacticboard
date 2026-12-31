import { create } from 'zustand';
import { demoDocument } from '../../board-engine/model/defaults';
import { invertOperation } from '../../board-engine/model/history';
import { applyOperation, type Operation } from '../../board-engine/model/operations';
import type { BoardDocument } from '../../board-engine/model/types';
import { loadLocal } from './persistence';

interface Entry { undo: Operation; redo: Operation; key?: string; at: number }

const MAX_HISTORY = 200;
const COALESCE_MS = 1500;

interface DocumentState {
  doc: BoardDocument;
  past: Entry[];
  future: Entry[];
  /** coalesceKey가 같은 연속 입력(예: 이름 타이핑)은 되돌리기 한 번으로 묶는다. */
  dispatch: (op: Operation, opts?: { coalesceKey?: string }) => void;
  undo: () => void;
  redo: () => void;
  replaceDocument: (doc: BoardDocument) => void;
}

export const useDocumentStore = create<DocumentState>()((set, get) => ({
  doc: loadLocal() ?? demoDocument(),
  past: [],
  future: [],

  dispatch: (op, opts) => {
    const { doc, past } = get();
    const next = applyOperation(doc, op);
    if (next === doc) return;
    const now = Date.now();
    const key = opts?.coalesceKey;
    const last = past[past.length - 1];
    let entries: Entry[];
    if (key && last?.key === key && now - last.at < COALESCE_MS) {
      entries = [...past.slice(0, -1), { undo: last.undo, redo: op, key, at: now }];
    } else {
      entries = [...past, { undo: invertOperation(doc, op), redo: op, key, at: now }].slice(-MAX_HISTORY);
    }
    set({ doc: next, past: entries, future: [] });
  },

  undo: () => {
    const { doc, past, future } = get();
    const entry = past[past.length - 1];
    if (!entry) return;
    set({ doc: applyOperation(doc, entry.undo), past: past.slice(0, -1), future: [...future, entry] });
  },

  redo: () => {
    const { doc, past, future } = get();
    const entry = future[future.length - 1];
    if (!entry) return;
    set({ doc: applyOperation(doc, entry.redo), past: [...past, { ...entry, key: undefined }], future: future.slice(0, -1) });
  },

  replaceDocument: (doc) => set({ doc, past: [], future: [] }),
}));
