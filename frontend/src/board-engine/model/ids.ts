/* crypto.randomUUID는 https/localhost에서만 있다. 휴대폰에서 http로 접속해도 동작하도록 대체 방법을 둔다. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
