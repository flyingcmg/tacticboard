import { useEffect, useState } from 'react';

interface Props { label: string; valueMs: number; onCommit: (ms: number) => void; min?: number }

const fmt = (ms: number) => (ms / 1000).toFixed(1);

/** 초 단위 입력. 타이핑 중에는 입력값을 그대로 두고, 올바른 값일 때만 반영한다. */
export function SecondsInput({ label, valueMs, onCommit, min = 0 }: Props) {
  const [text, setText] = useState(fmt(valueMs));
  const [focused, setFocused] = useState(false);

  useEffect(() => { if (!focused) setText(fmt(valueMs)); }, [valueMs, focused]);

  return (
    <label className="field">
      <span>{label}</span>
      <input type="number" inputMode="decimal" step={0.1} min={min} value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); setText(fmt(valueMs)); }}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== '' && Number.isFinite(n)) onCommit(Math.round(n * 10) * 100);
        }} />
    </label>
  );
}
