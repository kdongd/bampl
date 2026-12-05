import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

export type Language = 'ko' | 'en';

const KEY = 'bampl.language';

/** 휴대폰 언어가 영어면 영어, 그 외에는 한국어 */
export function languageOf(locale: string | undefined): Language {
  return locale?.toLowerCase().startsWith('en') ? 'en' : 'ko';
}

function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

let language: Language = languageOf(deviceLocale());
let chosen = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

function load() {
  loading ??= AsyncStorage.getItem(KEY)
    .then((stored) => {
      // 불러오는 사이에 직접 골랐으면 그쪽을 따른다
      if (chosen || (stored !== 'ko' && stored !== 'en') || stored === language) return;
      language = stored;
      emit();
    })
    .catch(() => undefined);
  return loading;
}

/** 지금 언어. 화면 밖(요청 헤더 등)에서 쓴다 */
export const getLanguage = () => language;

/** KR / EN 버튼. 고른 언어는 이 기기에 기억한다 */
export function setLanguage(next: Language) {
  chosen = true;
  if (next === language) return;
  language = next;
  emit();
  void AsyncStorage.setItem(KEY, next).catch(() => undefined);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => language;

/** 언어가 바뀌면 다시 그린다 */
export function useLanguage(): Language {
  useEffect(() => {
    void load();
  }, []);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
