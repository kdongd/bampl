import { loadTokens, saveTokens } from './storage';
import type { Tokens } from './types';

/**
 * 지금 로그인 토큰. 화면과 API 요청이 모두 여기서 읽는다.
 * 앱을 켤 때 저장소에서 한 번 불러오고(restoreSession), 바뀌면 저장소에도 쓴다.
 */
let tokens: Tokens | null = null;
let restored = false;
const listeners = new Set<() => void>();

export const getTokens = () => tokens;
export const isRestored = () => restored;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  listeners.forEach((listener) => listener());
}

export async function setTokens(next: Tokens | null): Promise<void> {
  tokens = next;
  notify();
  await saveTokens(next).catch(() => undefined);
}

export async function restoreSession(): Promise<void> {
  if (restored) return;
  tokens = await loadTokens().catch(() => null);
  restored = true;
  notify();
}
