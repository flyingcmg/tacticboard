import type { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function Button({ active, className = '', ...rest }: Props) {
  return <button type="button" className={`btn ${active ? 'is-active' : ''} ${className}`} aria-pressed={active} {...rest} />;
}
