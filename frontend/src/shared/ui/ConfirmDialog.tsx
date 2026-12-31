import { Button } from './Button';

interface Props {
  message: string;
  /** 없으면 안내만 보여주는 창(확인 버튼 하나)이 된다. */
  onConfirm?: () => void;
  onClose: () => void;
}

/* 브라우저 기본 confirm/alert는 일부 환경(미리보기, 앱 내 웹뷰)에서 동작하지 않아 직접 만든다. */
export function ConfirmDialog({ message, onConfirm, onClose }: Props) {
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label="확인" onClick={(e) => e.stopPropagation()}>
        <p>{message}</p>
        <div className="seg">
          {onConfirm && <Button onClick={onClose}>취소</Button>}
          <Button active autoFocus onClick={() => { onConfirm?.(); onClose(); }}>확인</Button>
        </div>
      </div>
    </div>
  );
}
