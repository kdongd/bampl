import { useCallback, useEffect, useState } from 'react';

import { addRecent, parseRecent } from './recent';
import { loadRecentText, saveRecentText } from './recentStorage';

/** 최근 검색어 목록 · 넣기 · 하나 지우기 · 모두 지우기 (이 기기에만 남는다) */
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    void loadRecentText().then((text) => {
      if (alive) setRecent(parseRecent(text));
    });
    return () => {
      alive = false;
    };
  }, []);

  const update = useCallback((change: (list: string[]) => string[]) => {
    setRecent((list) => {
      const next = change(list);
      void saveRecentText(JSON.stringify(next));
      return next;
    });
  }, []);

  return {
    recent,
    add: (word: string) => update((list) => addRecent(list, word)),
    remove: (word: string) => update((list) => list.filter((item) => item !== word)),
    clear: () => update(() => []),
  };
}
