import type { VenueCategory } from '@/api/venues';

/** 지도에 올리는 매장 한 곳 */
export type MapPin = { id: number; name: string; category: VenueCategory; latitude: number; longitude: number };

export type LatLng = { latitude: number; longitude: number };

export type NaverMapProps = {
  clientId: string;
  pins: MapPin[];
  selectedId: number | null;
  /** 가까운 순을 켜서 내 위치를 알 때만 */
  myLocation: LatLng | null;
  /** 폰이 향한 방향 (북쪽 0°, 시계 방향). 모르면 null — 내 위치 점의 빛으로 보여 준다 */
  heading: number | null;
  /** 바뀔 때마다 처음 화면(내 위치 또는 매장이 몰린 곳)으로 돌아간다 — 내 위치 버튼 */
  recenter: number;
  onSelect: (id: number) => void;
  /** 키가 틀렸거나 등록하지 않은 주소에서 열었을 때 */
  onAuthFailure: () => void;
};

/** 핀이 없을 때 보이는 곳 — 서울 한가운데 */
export const SEOUL_CENTER: LatLng = { latitude: 37.5512, longitude: 126.9882 };

/** 처음 보여 줄 확대 정도. 골목과 매장 이름이 보이는 정도 (네이버 지도 앱과 비슷하게) */
export const START_ZOOM = 15;

/** 이 확대 정도부터 핀 아래에 매장 이름을 보여 준다. 더 멀리 보면 이름이 겹쳐서 숨긴다. */
export const LABEL_ZOOM = 14;

/** 이 거리 안의 매장은 한 동네로 본다 */
const NEARBY_METERS = 1500;

export const naverMapScriptUrl = (clientId: string) =>
  `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}`;

/** 두 지점 사이 거리 (m). 서울 안처럼 가까운 거리라서 평면으로 계산해도 충분하다. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const metersPerDegree = 111_320;
  const dy = (a.latitude - b.latitude) * metersPerDegree;
  const dx = (a.longitude - b.longitude) * metersPerDegree * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(dx, dy);
}

/** 서울 근처인지 (서울 한가운데에서 30km 안). 서울 밖에서 열면 내 위치 대신 매장이 많은 곳을 보여 준다. */
export const isNearSeoul = (point: LatLng) => distanceMeters(point, SEOUL_CENTER) <= 30_000;

/**
 * 지도를 처음 열 때 보여 줄 곳.
 * 서울 전체를 한 번에 보여 주지 않고, 네이버 지도처럼 한 동네를 크게 보여 준다.
 * 내 위치를 알면 내 위치, 아니면 매장이 가장 많이 모인 동네의 가운데.
 */
export function startView(pins: MapPin[], myLocation: LatLng | null): { center: LatLng; zoom: number } {
  if (myLocation) return { center: myLocation, zoom: START_ZOOM };
  if (pins.length === 0) return { center: SEOUL_CENTER, zoom: 12 };

  let busiest: MapPin[] = [];
  for (const pin of pins) {
    const nearby = pins.filter((other) => distanceMeters(pin, other) <= NEARBY_METERS);
    if (nearby.length > busiest.length) busiest = nearby;
  }
  const center = {
    latitude: busiest.reduce((sum, pin) => sum + pin.latitude, 0) / busiest.length,
    longitude: busiest.reduce((sum, pin) => sum + pin.longitude, 0) / busiest.length,
  };
  return { center, zoom: START_ZOOM };
}

/** 업종마다 핀 색을 달리해서 지도에서 바로 구분되게 한다 */
export const PIN_COLORS: Record<VenueCategory, string> = {
  CLUB: '#7B4DFF',
  LOUNGE_BAR: '#F2662F',
  BAR: '#E23D78',
  SOLO_BAR: '#14A06F',
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** 업종 아이콘 (흰 선, 24칸 기준): 클럽 미러볼 · 라운지바 소파 · 칵테일바 칵테일잔 · 혼술바 얼음 잔 */
export const PIN_ICONS: Record<VenueCategory, string> = {
  CLUB:
    '<path d="M12 1.5V5.5"/><circle cx="12" cy="14" r="8"/>' +
    '<path d="M4 14h16M5.6 10h12.8M5.6 18h12.8M12 6c-2.4 2.2-3.4 5-3.4 8s1 5.8 3.4 8M12 6c2.4 2.2 3.4 5 3.4 8s-1 5.8-3.4 8"/>',
  LOUNGE_BAR:
    '<path d="M5.5 11V8.5a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3V11"/>' +
    '<path d="M3 12.5a2 2 0 0 1 4 0V14h10v-1.5a2 2 0 0 1 4 0V18H3Z"/><path d="M5 18v2M19 18v2"/>',
  BAR: '<path d="M4 4h16l-8 9Z"/><path d="M12 13v7M8 20h8"/><path d="M14 4l3-2.5"/>',
  SOLO_BAR: '<path d="M5 6h14l-1.6 12.6a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8Z"/><rect x="9" y="10.5" width="5.5" height="5.5" rx="1" transform="rotate(-12 11.75 13.25)"/>',
};

/**
 * 핀 크기와, 매장 위치에 놓일 점(anchor). 평소에는 동그라미 가운데, 고른 매장은 물방울 끝.
 */
export const pinSize = (selected: boolean) =>
  selected
    ? { width: 38, height: 48, anchorX: 19, anchorY: 48 }
    : { width: 28, height: 28, anchorX: 14, anchorY: 14 };

const iconSvg = (category: VenueCategory, size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" ` +
  `stroke-linecap="round" stroke-linejoin="round">${PIN_ICONS[category]}</svg>`;

/**
 * 핀 모양 (네이버 지도처럼).
 * 평소: 업종 색 동그라미 안에 업종 아이콘. 고른 매장: 같은 색 물방울 핀 안에 아이콘, 이름은 굵게.
 * 지도 라이브러리가 HTML 글자로 받기 때문에 문자열로 만든다. 모양은 PIN_CSS에 있다.
 */
export function pinHtml(pin: Pick<MapPin, 'name' | 'category'>, selected: boolean): string {
  const color = PIN_COLORS[pin.category];
  const label = `<span class="bp-label">${escapeHtml(pin.name)}</span>`;
  if (!selected) {
    return `<div class="bp-pin"><div class="bp-dot" style="background:${color}">${iconSvg(pin.category, 16)}</div>${label}</div>`;
  }
  return (
    '<div class="bp-pin bp-selected">' +
    `<svg width="38" height="48" viewBox="0 0 38 48"><path d="M19 47C19 47 2 29.5 2 18.5A17 17 0 0 1 36 18.5C36 29.5 19 47 19 47Z" fill="${color}" stroke="#fff" stroke-width="2"/></svg>` +
    `<div class="bp-icon">${iconSvg(pin.category, 20)}</div>${label}</div>`
  );
}

/**
 * 내 위치: 파란 점 + 폰이 향한 쪽으로 퍼지는 부채꼴 빛 (네이버 지도처럼, 점에서 멀어질수록 옅어진다).
 * 빛은 방향을 알 때만 보인다 (앱에서만, 웹은 점만). 96px 상자의 가운데가 내 위치.
 * 빛을 CSS 마스크로 그리면 아이폰에서 지도를 확대 · 축소하는 동안 사라져서 SVG로 그린다.
 */
export const MY_LOCATION_SIZE = 96;
export const MY_LOCATION_ANCHOR = MY_LOCATION_SIZE / 2;
export const MY_LOCATION_HTML =
  '<div class="bp-me-wrap">' +
  '<svg class="bp-me-beam" width="96" height="96" viewBox="0 0 96 96">' +
  '<defs><radialGradient id="bp-beam" cx="48" cy="48" r="46" gradientUnits="userSpaceOnUse">' +
  '<stop offset="0.12" stop-color="#2F80ED" stop-opacity="0.6"/><stop offset="1" stop-color="#2F80ED" stop-opacity="0"/>' +
  '</radialGradient></defs>' +
  // 위(북쪽)를 향한 50° 부채꼴. 돌리는 것은 앱이 알려 준 방향만큼 상자째로
  '<path d="M48 48 L27.7 4.5 A48 48 0 0 1 68.3 4.5 Z" fill="url(#bp-beam)"/>' +
  '</svg><div class="bp-me"></div></div>';

/** 방향을 돌릴 때 359° → 1° 를 한 바퀴 돌지 않고 2°만 돌도록, 지금 각도에서 가장 가까운 쪽으로 이어 붙인다 */
export function nextRotation(current: number | null, heading: number): number {
  if (current === null) return heading;
  return current + ((((heading - current) % 360) + 540) % 360) - 180;
}

/**
 * 핀 · 이름 · 내 위치 모양. 지도를 감싼 상자에 bp-far가 붙으면(멀리 볼 때) 이름을 숨긴다.
 * 고른 매장 이름은 멀리 볼 때도 보인다.
 */
export const PIN_CSS = `
.bp-pin { position: relative; filter: drop-shadow(0 1px 2px rgba(0,0,0,.35)); }
.bp-pin svg { display: block; }
.bp-dot { width: 28px; height: 28px; box-sizing: border-box; border: 2px solid #fff; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; }
.bp-icon { position: absolute; top: 8.5px; left: 9px; }
.bp-label {
  position: absolute; top: 100%; left: 50%; transform: translateX(-50%); margin-top: 2px;
  white-space: nowrap; font: 600 12px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif; color: #1C1C1C;
  text-shadow: -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff, 0 0 3px #fff;
}
.bp-selected .bp-label { font-size: 13px; font-weight: 800; }
.bp-far .bp-pin:not(.bp-selected) .bp-label { display: none; }
.bp-me-wrap { position: relative; width: 96px; height: 96px; pointer-events: none; }
.bp-me-beam { position: absolute; left: 0; top: 0; display: none; transform-origin: 48px 48px;
  transition: transform .3s ease-out; }
.bp-me { position: absolute; left: 40px; top: 40px;
  width: 16px; height: 16px; border-radius: 50%; background: #2F80ED; border: 3px solid #fff; box-sizing: border-box;
  box-shadow: 0 0 0 6px rgba(47,128,237,.2), 0 1px 3px rgba(0,0,0,.3); }
`;
