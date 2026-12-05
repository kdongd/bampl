const KEY = 'bampl.recentSearches';

/** 웹: 최근 검색어는 브라우저 저장소(localStorage)에 둔다. 앱은 recentStorage.ts */
export async function loadRecentText(): Promise<string | null> {
  return globalThis.localStorage?.getItem(KEY) ?? null;
}

export async function saveRecentText(text: string): Promise<void> {
  globalThis.localStorage?.setItem(KEY, text);
}
