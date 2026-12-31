import type { ReactNode } from 'react';
import { Button } from './Button';

interface Props { title: string; open: boolean; onClose: () => void; children: ReactNode }

/* PC에서는 고정 패널, 태블릿은 옆 서랍, 모바일은 바텀시트 (CSS로 전환) */
export function Panel({ title, open, onClose, children }: Props) {
  return (
    <aside className={`panel ${open ? 'is-open' : ''}`} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <Button className="panel-close" onClick={onClose}>닫기</Button>
      </header>
      {children}
    </aside>
  );
}
