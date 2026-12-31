import { PATH_LABEL, SWATCHES, TEAM_LABEL } from '../../board-engine/model/defaults';
import type { TeamSide } from '../../board-engine/model/types';
import { clipConflicts, defaultClipFor } from '../../board-engine/model/timeline';
import { getPitch } from '../../board-engine/pitch/registry';
import { Button } from '../../shared/ui/Button';
import { SecondsInput } from '../../shared/ui/SecondsInput';
import { useState } from 'react';
import { deleteSelection } from './actions';
import { useDocumentStore } from './documentStore';
import { useUiStore } from './uiStore';

export function Inspector() {
  const [notice, setNotice] = useState('');
  const selection = useUiStore((s) => s.selection);
  const doc = useDocumentStore((s) => s.doc);
  const dispatch = useDocumentStore((s) => s.dispatch);

  if (selection?.kind === 'ball' && doc.ball) {
    return (
      <div className="inspector">
        <p>공을 드래그해 옮길 수 있습니다.</p>
        <Button className="danger" onClick={deleteSelection}>공 삭제</Button>
      </div>
    );
  }

  if (selection?.kind === 'path') {
    const path = doc.paths[selection.id];
    if (!path) return <p>선수, 공, 경로를 선택하면 정보를 바꿀 수 있습니다.</p>;
    const isCurve = path.segments.some((s) => s.type === 'QUAD');
    const clip = doc.timeline.clips.find((c) => c.pathId === path.id);
    const pitch = getPitch(doc.pitchId);
    const addable = !clip && path.kind !== 'FREE' && path.actorId ? defaultClipFor(doc, path, pitch) : null;

    const changeKind = (kind: 'MOVE' | 'PASS' | 'DRIBBLE') => {
      setNotice('');
      if (clip && clipConflicts(doc.timeline.clips, { ...clip, type: kind })) {
        setNotice('같은 시간대의 다른 동작과 겹쳐서 종류를 바꿀 수 없습니다. 시작 시간을 먼저 옮겨 주세요.');
        return;
      }
      dispatch({ type: 'batch', ops: [
        { type: 'path.update', id: path.id, patch: { kind } },
        ...(clip ? [{ type: 'clip.update' as const, id: clip.id, patch: { type: kind } }] : []),
      ] });
    };

    return (
      <div className="inspector">
        {path.kind !== 'FREE' && (
          <div className="field">
            <span>종류</span>
            <div className="seg">
              {(['MOVE', 'PASS', 'DRIBBLE'] as const).map((k) => (
                <Button key={k} active={path.kind === k} onClick={() => changeKind(k)}>{PATH_LABEL[k]}</Button>
              ))}
            </div>
            <p>경로 가운데의 흰 점을 끌면 곡선이 됩니다.</p>
            {isCurve && (
              <Button onClick={() => dispatch({
                type: 'path.update', id: path.id,
                patch: { segments: [{ type: 'LINE', to: path.segments[path.segments.length - 1].to }] },
              })}>직선으로</Button>
            )}
          </div>
        )}
        {clip && (
          <>
            <SecondsInput label="시작(초)" valueMs={clip.startMs}
              onCommit={(ms) => dispatch({ type: 'clip.update', id: clip.id, patch: { startMs: ms } }, { coalesceKey: `clip:${clip.id}` })} />
            <SecondsInput label="길이(초)" valueMs={clip.durationMs} min={0.1}
              onCommit={(ms) => dispatch({ type: 'clip.update', id: clip.id, patch: { durationMs: ms } }, { coalesceKey: `clipdur:${clip.id}` })} />
            <div className="field">
              <span>속도 변화</span>
              <div className="seg">
                <Button active={clip.easing === 'linear'} onClick={() => dispatch({ type: 'clip.update', id: clip.id, patch: { easing: 'linear' } })}>일정하게</Button>
                <Button active={clip.easing === 'easeInOut'} onClick={() => dispatch({ type: 'clip.update', id: clip.id, patch: { easing: 'easeInOut' } })}>부드럽게</Button>
              </div>
            </div>
            <Button onClick={() => dispatch({ type: 'clip.remove', id: clip.id })}>타임라인에서 제외</Button>
          </>
        )}
        {addable && <Button onClick={() => dispatch({ type: 'clip.add', clip: addable })}>타임라인에 추가</Button>}
        {notice && <p role="alert">{notice}</p>}
        <Button className="danger" onClick={deleteSelection}>경로 삭제</Button>
      </div>
    );
  }

  const player = selection?.kind === 'player' ? doc.players[selection.id] : undefined;
  if (!player) return <p>선수, 공, 경로를 선택하면 정보를 바꿀 수 있습니다.</p>;

  const patch = (p: { team?: TeamSide; number?: number; name?: string; color?: string }, key?: string) =>
    dispatch({ type: 'player.update', id: player.id, patch: p }, key ? { coalesceKey: key } : undefined);

  return (
    <div className="inspector">
      <div className="field">
        <span>팀</span>
        <div className="seg">
          {(['HOME', 'AWAY'] as const).map((t) => (
            <Button key={t} active={player.team === t} onClick={() => patch({ team: t })}>{TEAM_LABEL[t]}</Button>
          ))}
        </div>
      </div>
      <label className="field">
        <span>이름</span>
        <input value={player.name} maxLength={20} onChange={(e) => patch({ name: e.target.value }, `name:${player.id}`)} />
      </label>
      <label className="field">
        <span>등번호</span>
        <input
          key={player.id} type="number" min={1} max={99} defaultValue={player.number}
          onChange={(e) => { if (e.target.value !== '') patch({ number: Number(e.target.value) }, `num:${player.id}`); }}
          onBlur={(e) => { e.target.value = String(player.number); }}
        />
      </label>
      <div className="field">
        <span>색상</span>
        <div className="swatches">
          {SWATCHES.map((c) => (
            <button key={c} type="button" className={`swatch ${player.color === c ? 'is-active' : ''}`}
              style={{ background: c }} aria-label={`색상 ${c}`} onClick={() => patch({ color: c })} />
          ))}
        </div>
      </div>
      <Button className="danger" onClick={deleteSelection}>선수 삭제</Button>
    </div>
  );
}
