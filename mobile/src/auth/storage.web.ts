import type { LoginMethod, Tokens } from './types';

const TOKENS_KEY = 'bampl.tokens';
const METHOD_KEY = 'bampl.lastLoginMethod';

/** 웹: 브라우저 저장소(localStorage)에 둔다. 앱은 storage.ts */
export async function loadTokens(): Promise<Tokens | null> {
  const text = globalThis.localStorage?.getItem(TOKENS_KEY);
  return text ? (JSON.parse(text) as Tokens) : null;
}

export async function saveTokens(tokens: Tokens | null): Promise<void> {
  if (tokens) globalThis.localStorage?.setItem(TOKENS_KEY, JSON.stringify(tokens));
  else globalThis.localStorage?.removeItem(TOKENS_KEY);
}

export async function loadLastMethod(): Promise<LoginMethod | null> {
  return (globalThis.localStorage?.getItem(METHOD_KEY) as LoginMethod | null) ?? null;
}

export async function saveLastMethod(method: LoginMethod): Promise<void> {
  globalThis.localStorage?.setItem(METHOD_KEY, method);
}
