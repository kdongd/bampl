/** 최근 검색어는 10개까지, 새로 찾은 말이 맨 앞 */
export const MAX_RECENT = 10;

/** 같은 말은 앞으로 올리고, 빈 말은 넣지 않는다 */
export function addRecent(list: string[], word: string): string[] {
  const text = word.trim();
  if (!text) return list;
  return [text, ...list.filter((item) => item !== text)].slice(0, MAX_RECENT);
}

/** 저장된 글을 목록으로. 모양이 이상하면 빈 목록 */
export function parseRecent(text: string | null): string[] {
  if (!text) return [];
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}
