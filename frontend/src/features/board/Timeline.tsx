import { useRef } from 'react';
import { PATH_COLOR, PATH_LABEL } from '../../board-engine/model/defaults';
import { clipConflicts, clipEnd } from '../../board-engine/model/timeline';
import type { Clip } from '../../board-engine/model/types';
import { Button } from '../../shared/ui/Button';
import { useDocumentStore } from './documentStore';
import { SPEEDS, selectLocked, usePlaybackStore } from './playbackStore';
import { useUiStore } from './uiStore';

const seconds = (ms: number) => (ms / 1000).toFixed(1);

function Controls() {
  const duration = useDocumentStore((s) => s.doc.timeline.durationMs);
  const { playing, timeMs, speed, play, pause, restart, stop, seek, setSpeed } = usePlaybackStore();
  const locked = usePlaybackStore(selectLocked);
  const { showClips, toggleClips } = useUiStore();

  return (
    <div className="timeline-controls">
      <Button onClick={() => restart(duration)} disabled={duration === 0}>처음부터</Button>
      <Button active={playing} onClick={() => (playing ? pause() : play(duration))} disabled={duration === 0}>
        {playing ? '일시정지' : '재생'}
      </Button>
      <select aria-label="재생 속도" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
        {SPEEDS.map((s) => <option key={s} value={s}>{s}배속</option>)}
      </select>
      <input type="range" min={0} max={Math.max(duration, 1)} step={10} value={Math.min(timeMs, duration)}
        disabled={duration === 0} aria-label="타임라인"
        onChange={(e) => { pause(); seek(Number(e.target.value)); }} />
      <span className="time-label">{seconds(Math.min(timeMs, duration))} / {seconds(duration)}초</span>
      {locked && !playing && <Button onClick={stop}>편집으로</Button>}
      <Button active={showClips} onClick={toggleClips}>동작 목록</Button>
    </div>
  );
}

function Playhead({ span }: { span: number }) {
  const timeMs = usePlaybackStore((s) => s.timeMs);
  return <div className="playhead" style={{ left: `${Math.min(100, (timeMs / span) * 100)}%` }} />;
}

function ClipRow({ clip, span, selectedPath }: { clip: Clip; span: number; selectedPath: string | null }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; start: number; span: number } | null>(null);
  const player = useDocumentStore((s) => s.doc.players[clip.actorId]);
  const dispatch = useDocumentStore((s) => s.dispatch);
  const select = useUiStore((s) => s.select);

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const width = trackRef.current?.getBoundingClientRect().width;
    if (!d || !width) return;
    const start = Math.max(0, Math.round((d.start + ((e.clientX - d.x) / width) * d.span) / 100) * 100);
    const clips = useDocumentStore.getState().doc.timeline.clips;
    const current = clips.find((c) => c.id === clip.id);
    if (!current || start === current.startMs || clipConflicts(clips, { ...current, startMs: start })) return;
    dispatch({ type: 'clip.update', id: clip.id, patch: { startMs: start } }, { coalesceKey: `clip:${clip.id}` });
  };

  return (
    <div className="clip-row">
      <span className="clip-label">{player ? `${player.number}번 ` : ''}{PATH_LABEL[clip.type]}</span>
      <div className="clip-track" ref={trackRef}>
        <div role="button" tabIndex={0} aria-label={`${PATH_LABEL[clip.type]} ${seconds(clip.startMs)}초부터 ${seconds(clipEnd(clip))}초까지`}
          className={`clip-bar ${selectedPath === clip.pathId ? 'is-active' : ''}`}
          style={{ left: `${(clip.startMs / span) * 100}%`, width: `${(clip.durationMs / span) * 100}%`, background: PATH_COLOR[clip.type] }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, start: clip.startMs, span };
            select({ kind: 'path', id: clip.pathId });
          }}
          onPointerMove={onMove}
          onPointerUp={() => { drag.current = null; }}
          onKeyDown={(e) => { if (e.key === 'Enter') select({ kind: 'path', id: clip.pathId }); }} />
      </div>
    </div>
  );
}

export function Timeline() {
  const clips = useDocumentStore((s) => s.doc.timeline.clips);
  const duration = useDocumentStore((s) => s.doc.timeline.durationMs);
  const selection = useUiStore((s) => s.selection);
  const showClips = useUiStore((s) => s.showClips);
  const span = Math.max(duration, 3000) * 1.05;
  const sorted = [...clips].sort((a, b) => a.startMs - b.startMs);

  return (
    <footer className="timeline">
      <Controls />
      {showClips && (
        <div className="clip-list">
          {sorted.length === 0 && <p>선수 위에서 시작하는 이동·패스·드리블 경로를 그리면 여기에 동작이 생깁니다.</p>}
          <div className="clip-rows">
            {sorted.map((c) => <ClipRow key={c.id} clip={c} span={span} selectedPath={selection?.kind === 'path' ? selection.id : null} />)}
            {sorted.length > 0 && <div className="playhead-area"><Playhead span={span} /></div>}
          </div>
        </div>
      )}
    </footer>
  );
}
