/** 지도에 올리는 매장 한 곳 */
export type MapPin = { id: number; name: string; latitude: number; longitude: number };

export type NaverMapProps = {
  clientId: string;
  pins: MapPin[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** 키가 틀렸거나 등록하지 않은 주소에서 열었을 때 */
  onAuthFailure: () => void;
};

/** 지도를 처음 열 때 보이는 곳 — 서울 한가운데 */
export const SEOUL_CENTER = { latitude: 37.5512, longitude: 126.9882 };

export const naverMapScriptUrl = (clientId: string) =>
  `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}`;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/**
 * 핀 모양. 평소에는 작은 검은 점, 고른 매장은 이름이 적힌 알약 모양.
 * 지도 라이브러리가 HTML 글자로 받기 때문에 문자열로 만든다.
 */
export function pinHtml(name: string, selected: boolean): string {
  if (!selected) {
    return '<div style="width:16px;height:16px;border-radius:8px;background:#1C1C1C;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>';
  }
  return (
    '<div style="transform:translate(-50%,-100%);display:inline-block;white-space:nowrap;padding:6px 11px;border-radius:16px;' +
    'background:#1C1C1C;color:#fff;font:600 13px -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.35)">' +
    escapeHtml(name) +
    '</div>'
  );
}
