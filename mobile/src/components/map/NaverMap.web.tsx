import { useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { text } from '@/i18n';

import {
  LABEL_ZOOM,
  MY_LOCATION_ANCHOR,
  MY_LOCATION_HTML,
  MY_LOCATION_SIZE,
  naverMapScriptUrl,
  PIN_CSS,
  pinHtml,
  pinSize,
  startView,
  type NaverMapProps,
} from './pin';

// 네이버 지도는 타입을 주지 않아서 any로 다룬다
type NaverWindow = Window & { naver?: any; navermap_authFailure?: () => void };

let loading: Promise<any> | undefined;

/** 네이버 지도 스크립트와 핀 모양(CSS)은 한 번만 불러온다. */
function loadNaverMaps(clientId: string): Promise<any> {
  loading ??= new Promise((resolve, reject) => {
    const style = document.createElement('style');
    style.textContent = PIN_CSS;
    document.head.appendChild(style);

    const script = document.createElement('script');
    script.src = naverMapScriptUrl(clientId);
    script.onload = () => resolve((window as NaverWindow).naver.maps);
    script.onerror = () => {
      loading = undefined;
      reject(new Error(text().venue.map.scriptError));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** 네이버 지도 (웹). 화면에 직접 그린다. 하는 일은 앱(NaverMap.tsx)의 지도 페이지와 같다. */
export function NaverMap({ clientId, pins, selectedId, myLocation, recenter, onSelect, onAuthFailure }: NaverMapProps) {
  const container = useRef<ComponentRef<typeof View>>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const me = useRef<any>(null);
  const viewKey = useRef('');
  const pannedTo = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (window as NaverWindow).navermap_authFailure = onAuthFailure;

    loadNaverMaps(clientId)
      .then((maps) => {
        if (cancelled) return;
        const element = container.current as unknown as HTMLElement;
        const latLng = (point: { latitude: number; longitude: number }) =>
          new maps.LatLng(point.latitude, point.longitude);

        if (!map.current) {
          const view = startView(pins, myLocation);
          map.current = new maps.Map(element, { center: latLng(view.center), zoom: view.zoom });
          // 멀리 볼 때는 매장 이름을 숨긴다
          const toggleLabels = () => element.classList.toggle('bp-far', map.current.getZoom() < LABEL_ZOOM);
          maps.Event.addListener(map.current, 'zoom_changed', toggleLabels);
          toggleLabels();
        }

        // 매장 목록 · 내 위치가 바뀌거나 내 위치 버튼을 누르면 처음 화면을 다시 잡는다 (핀을 고를 때는 그대로)
        const key = `${pins.map((pin) => pin.id).join(',')}|${myLocation ? 'me' : ''}|${recenter}`;
        if (key !== viewKey.current) {
          viewKey.current = key;
          const view = startView(pins, myLocation);
          map.current.setCenter(latLng(view.center));
          map.current.setZoom(view.zoom);
        }

        markers.current.forEach((marker) => marker.setMap(null));
        markers.current = pins.map((pin) => {
          const selected = pin.id === selectedId;
          const { anchorX, anchorY } = pinSize(selected);
          const marker = new maps.Marker({
            map: map.current,
            position: latLng(pin),
            zIndex: selected ? 100 : 1,
            icon: { content: pinHtml(pin, selected), anchor: new maps.Point(anchorX, anchorY) },
          });
          maps.Event.addListener(marker, 'click', () => onSelect(pin.id));
          return marker;
        });

        // 내 위치 점은 한 번만 만들고 옮기기만 한다 (다시 만들면 깜빡인다)
        if (myLocation && !me.current) {
          me.current = new maps.Marker({
            map: map.current,
            position: latLng(myLocation),
            zIndex: 50,
            clickable: false,
            icon: {
              content: MY_LOCATION_HTML,
              size: new maps.Size(MY_LOCATION_SIZE, MY_LOCATION_SIZE),
              anchor: new maps.Point(MY_LOCATION_ANCHOR, MY_LOCATION_ANCHOR),
            },
          });
        } else if (myLocation) {
          me.current.setPosition(latLng(myLocation));
        } else {
          me.current?.setMap(null);
          me.current = null;
        }

        // 고른 매장이 바뀌면 그 매장으로 지도를 옮긴다
        const selected = pins.find((pin) => pin.id === selectedId);
        if (selected && pannedTo.current !== selected.id) map.current.panTo(latLng(selected));
        pannedTo.current = selected?.id ?? null;
      })
      .catch(onAuthFailure);

    return () => {
      cancelled = true;
    };
  }, [clientId, pins, selectedId, myLocation, recenter, onSelect, onAuthFailure]);

  return <View ref={container} style={styles.map} />;
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
