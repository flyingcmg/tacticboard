import { TEAM_LABEL } from '../../board-engine/model/defaults';
import { findOverflows } from '../../board-engine/model/rules';
import { getPitch } from '../../board-engine/pitch/registry';
import { useDocumentStore } from './documentStore';

export function TeamLimitNotice() {
  const doc = useDocumentStore((s) => s.doc);
  const limit = getPitch(doc.pitchId).playersPerTeam;
  const overflows = findOverflows(doc, limit);
  if (overflows.length === 0) return null;

  return (
    <div className="limit-notice" role="status">
      {overflows.map((o) => (
        <p key={o.team}>{TEAM_LABEL[o.team]}팀이 적정 인원({o.limit}명)을 초과했습니다. 현재 {o.count}명</p>
      ))}
    </div>
  );
}
