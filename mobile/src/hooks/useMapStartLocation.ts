import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { isNearSeoul, type LatLng } from '@/components/map/pin';

/**
 * 지도를 처음 열 때 내 위치에서 시작하도록 위치를 한 번 가져온다 (네이버 지도처럼).
 * 권한은 지도 탭을 처음 열 때 묻는다. 거절했거나 서울 밖이면 null — 매장이 많은 동네에서 시작한다.
 * 가까운 순 필터와는 따로 움직인다 (지도를 열었다고 목록 순서가 바뀌지 않게).
 */
export function useMapStartLocation(): LatLng | null {
  const [location, setLocation] = useState<LatLng | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) return;
        const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const here = { latitude: coords.latitude, longitude: coords.longitude };
        if (!cancelled && isNearSeoul(here)) setLocation(here);
      } catch {
        // 위치를 못 가져와도 지도는 그대로 쓸 수 있다
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return location;
}
