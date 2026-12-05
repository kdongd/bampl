/** 한 화면 묶음의 글자. 영어는 한국어와 같은 이름을 모두 채워야 한다 */
export function defineText<T>(text: { ko: T; en: NoInfer<T> }) {
  return text;
}
