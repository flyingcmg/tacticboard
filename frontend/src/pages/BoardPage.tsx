import { useEffect } from 'react';
import { BoardStage } from '../board-engine/render/BoardStage';
import { deleteSelection } from '../features/board/actions';
import { useDocumentStore } from '../features/board/documentStore';
import { Inspector } from '../features/board/Inspector';
import { TeamLimitNotice } from '../features/board/TeamLimitNotice';
import { TopBar } from '../features/board/TopBar';
import { TOOLS, useUiStore } from '../features/board/uiStore';
import { useAutosave } from '../features/board/useAutosave';
import { Timeline } from '../features/board/Timeline';
import { usePlaybackLoop } from '../features/board/usePlaybackLoop';
import { selectLocked, usePlaybackStore } from '../features/board/playbackStore';
import { Button } from '../shared/ui/Button';
import { Panel } from '../shared/ui/Panel';

export function BoardPage() {
  const { tool, setTool, inspectorOpen, toggleInspector } = useUiStore();
  useAutosave();
  usePlaybackLoop();
  const locked = usePlaybackStore(selectLocked);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (e.key === ' ' && !mod && !(e.target as HTMLElement).closest('button, select, [role=button]')) {
        e.preventDefault();
        const duration = useDocumentStore.getState().doc.timeline.durationMs;
        const pb = usePlaybackStore.getState();
        if (pb.playing) pb.pause(); else pb.play(duration);
      } else if (mod && key === 'z') {
        e.preventDefault();
        const { undo, redo } = useDocumentStore.getState();
        if (e.shiftKey) redo(); else undo();
      } else if (mod && key === 'y') {
        e.preventDefault();
        useDocumentStore.getState().redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelection();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="board-layout">
      <TopBar />
      <nav className="toolbar" aria-label="도구">
        {TOOLS.map((t) => (
          <Button key={t.id} active={tool === t.id} title={t.label} onClick={() => setTool(t.id)}>
            <span aria-hidden="true">{t.icon}</span>
            <small>{t.label}</small>
          </Button>
        ))}
      </nav>
      <main className="canvas-area"><BoardStage /><TeamLimitNotice />{locked && <div className="limit-notice play-notice" role="status"><p>재생 모드입니다. 편집하려면 &apos;편집으로&apos;를 누르세요.</p></div>}</main>
      <Panel title="속성" open={inspectorOpen} onClose={toggleInspector}><Inspector /></Panel>
      <Timeline />
    </div>
  );
}
