import * as SecureStore from 'expo-secure-store';

const KEY = 'bampl.recentSearches';

/** 앱: 최근 검색어는 폰 저장소에 둔다. 웹은 recentStorage.web.ts */
export async function loadRecentText(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY);
}

export async function saveRecentText(text: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, text);
}
