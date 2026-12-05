import { account } from './account';
import { common } from './common';
import { event } from './event';
import { home } from './home';
import { review } from './review';
import { saved } from './saved';
import { search } from './search';
import { venue } from './venue';
import { getLanguage, useLanguage, type Language } from './language';

export { getLanguage, setLanguage, useLanguage, type Language } from './language';

/** 화면 묶음별 글자. 새 묶음은 여기에 더한다 */
const groups = { common, home, venue, search, review, event, saved, account };

type Groups = typeof groups;
export type Text = { [K in keyof Groups]: Groups[K]['ko'] };

const pick = (language: Language) =>
  Object.fromEntries(Object.entries(groups).map(([key, group]) => [key, group[language]])) as Text;

const texts: Record<Language, Text> = { ko: pick('ko'), en: pick('en') };

/** 지금 언어의 글자. 화면 안에서는 useText를 쓴다 (언어가 바뀌면 다시 그리도록) */
export const text = (): Text => texts[getLanguage()];

/** 화면에서 쓰는 글자. 언어가 바뀌면 이 화면을 다시 그린다 */
export function useText(): Text {
  return texts[useLanguage()];
}
