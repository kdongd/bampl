import { useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { naverMapScriptUrl, pinHtml, SEOUL_CENTER, type NaverMapProps } from './pin';

// 네이버 지도는 타입을 주지 않아서 any로 다룬다
type NaverWindow = Window & { naver?: any; navermap_authFailure?: () => void };

let loading: Promise<any> | undefined;

/** 네이버 지도 스크립트는 한 번만 불러온다. */
function loadNaverMaps(clientId: string): Promise<any> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = naverMapScriptUrl(clientId);
    script.onload = () => resolve((window as NaverWindow).naver.maps);
    script.onerror = () => {
      loading = undefined;
      reject(new Error('네이버 지도를 불러오지 못했어요.'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** 네이버 지도 (웹). 화면에 직접 그린다. */
export function NaverMap({ clientId, pins, selectedId, onSelect, onAuthFailure }: NaverMapProps) {
  const container = useRef<ComponentRef<typeof View>>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const fittedFor = useRef('');

  useEffect(() => {
    let cancelled = false;
    (window as NaverWindow).navermap_authFailure = onAuthFailure;

    loadNaverMaps(clientId)
      .then((maps) => {
        if (cancelled) return;
        map.current ??= new maps.Map(container.current as unknown as HTMLElement, {
          center: new maps.LatLng(SEOUL_CENTER.latitude, SEOUL_CENTER.longitude),
          zoom: 12,
        });

        markers.current.forEach((marker) => marker.setMap(null));
        markers.current = pins.map((pin) => {
          const selected = pin.id === selectedId;
          const marker = new maps.Marker({
            map: map.current,
            position: new maps.LatLng(pin.latitude, pin.longitude),
            zIndex: selected ? 10 : 1,
            icon: { content: pinHtml(pin.name, selected), anchor: selected ? new maps.Point(0, 0) : new maps.Point(8, 8) },
          });
          maps.Event.addListener(marker, 'click', () => onSelect(pin.id));
          return marker;
        });

        // 핀 목록이 바뀌었을 때만 전체가 보이게 맞춘다 (핀을 고를 때마다 지도가 움직이지 않게)
        const key = pins.map((pin) => pin.id).join(',');
        if (key && key !== fittedFor.current) {
          fittedFor.current = key;
          if (pins.length === 1) {
            map.current.setCenter(new maps.LatLng(pins[0].latitude, pins[0].longitude));
          } else {
            const bounds = new maps.LatLngBounds();
            pins.forEach((pin) => bounds.extend(new maps.LatLng(pin.latitude, pin.longitude)));
            map.current.fitBounds(bounds, { top: 60, right: 40, bottom: 60, left: 40 });
          }
        }
      })
      .catch(onAuthFailure);

    return () => {
      cancelled = true;
    };
  }, [clientId, pins, selectedId, onSelect, onAuthFailure]);

  return <View ref={container} style={styles.map} />;
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
