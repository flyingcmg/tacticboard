import { parseDocument, type ParseResult } from '../../board-engine/model/schema';
import type { BoardDocument } from '../../board-engine/model/types';

const KEY = 'tacticboard:local-board';
const MAX_FILE_BYTES = 1_000_000;

/* 브라우저 저장소는 막혀 있거나 가득 찰 수 있어서 모든 접근을 try/catch로 감싼다. */
export function loadLocal(): BoardDocument | null {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return null;
    const r = parseDocument(text);
    return r.ok ? r.doc : null;
  } catch {
    return null;
  }
}

export function saveLocal(doc: BoardDocument): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(doc));
  } catch {
    /* 자동 저장 실패는 조용히 넘어간다. 파일 저장은 따로 가능하다. */
  }
}

interface DownloadsApi { save: (file: { filename: string; data: string }) => Promise<unknown> }

function fileName(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `tacticboard-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

export async function downloadDocument(doc: BoardDocument): Promise<void> {
  const json = JSON.stringify(doc, null, 2);
  // 호스팅 환경이 파일 저장 기능을 제공하면 그것을 먼저 쓴다.
  const host = (window as unknown as { claude?: { use: (name: string) => Promise<unknown> } }).claude;
  if (host) {
    try {
      const downloads = (await host.use('downloads')) as DownloadsApi | null;
      if (downloads) { await downloads.save({ filename: fileName(), data: json }); return; }
    } catch {
      return; // 사용자가 저장을 거절한 경우
    }
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName();
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readDocumentFile(file: File): Promise<ParseResult> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: '파일이 너무 큽니다. (최대 1MB)' };
  try {
    return parseDocument(await file.text());
  } catch {
    return { ok: false, error: '파일을 읽지 못했습니다.' };
  }
}
