import { useRef, useState } from 'react';
import { emptyDocument } from '../../board-engine/model/defaults';
import { Button } from '../../shared/ui/Button';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { useDocumentStore } from './documentStore';
import { downloadDocument, readDocumentFile } from './persistence';
import { useUiStore } from './uiStore';
import { MAX_ZOOM, MIN_ZOOM } from '../../board-engine/geometry/viewport';

export function TopBar() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<{ message: string; onConfirm?: () => void } | null>(null);
  const { doc, past, future, undo, redo, replaceDocument } = useDocumentStore();
  const { view, setView, resetView, select, inspectorOpen, toggleInspector } = useUiStore();

  const zoomBy = (k: number) => setView({ ...view, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * k)) });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const result = await readDocumentFile(file);
    if (!result.ok) { setDialog({ message: result.error }); return; }
    setDialog({
      message: '현재 보드를 불러온 파일로 바꿉니다. 계속할까요?',
      onConfirm: () => { replaceDocument(result.doc); select(null); resetView(); },
    });
  };

  const onNew = () => setDialog({
    message: '현재 보드를 지우고 새로 시작합니다. 계속할까요?',
    onConfirm: () => { replaceDocument(emptyDocument(doc.pitchId)); select(null); resetView(); },
  });

  return (
    <header className="topbar">
      <h1>TacticBoard</h1>
      <span className="status">로컬 연습 보드</span>
      <Button onClick={undo} disabled={past.length === 0} title="되돌리기 (Ctrl+Z)">되돌리기</Button>
      <Button onClick={redo} disabled={future.length === 0} title="다시 실행 (Ctrl+Shift+Z)">다시</Button>
      <Button onClick={() => zoomBy(1 / 1.25)} aria-label="축소">−</Button>
      <Button onClick={resetView} title="화면 맞춤">{Math.round(view.zoom * 100)}%</Button>
      <Button onClick={() => zoomBy(1.25)} aria-label="확대">＋</Button>
      <Button onClick={() => void downloadDocument(doc)}>저장</Button>
      <Button onClick={() => fileRef.current?.click()}>불러오기</Button>
      <Button onClick={onNew}>새로</Button>
      <input ref={fileRef} type="file" accept=".json,application/json" hidden
        onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
      <Button className="panel-toggle" active={inspectorOpen} onClick={toggleInspector}>속성</Button>
      {dialog && <ConfirmDialog message={dialog.message} onConfirm={dialog.onConfirm} onClose={() => setDialog(null)} />}
    </header>
  );
}
