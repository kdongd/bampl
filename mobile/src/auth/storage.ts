import * as SecureStore from 'expo-secure-store';

import type { LoginMethod, Tokens } from './types';

const TOKENS_KEY = 'bampl.tokens';
const METHOD_KEY = 'bampl.lastLoginMethod';

/** 앱: 로그인 토큰은 폰의 보안 저장소(키체인 · 키스토어)에 둔다. 웹은 storage.web.ts */
export async function loadTokens(): Promise<Tokens | null> {
  const text = await SecureStore.getItemAsync(TOKENS_KEY);
  return text ? (JSON.parse(text) as Tokens) : null;
}

export async function saveTokens(tokens: Tokens | null): Promise<void> {
  if (tokens) await SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));
  else await SecureStore.deleteItemAsync(TOKENS_KEY);
}

export async function loadLastMethod(): Promise<LoginMethod | null> {
  return (await SecureStore.getItemAsync(METHOD_KEY)) as LoginMethod | null;
}

export async function saveLastMethod(method: LoginMethod): Promise<void> {
  await SecureStore.setItemAsync(METHOD_KEY, method);
}
