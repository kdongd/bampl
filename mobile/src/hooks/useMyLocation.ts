import * as Location from 'expo-location';
import { useCallback, useState } from 'react';

export type MyLocation =
  | { state: 'off' }
  | { state: 'loading' }
  | { state: 'on'; latitude: number; longitude: number }
  | { state: 'failed'; message: string };

/**
 * 내 위치 켜기 · 끄기. 켤 때만 권한을 묻는다 (앱을 열자마자 묻지 않는다).
 * 웹은 https나 localhost에서만 위치를 준다 — 아이폰 Safari로 맥 IP에 접속하면 실패할 수 있다.
 */
export function useMyLocation() {
  const [location, setLocation] = useState<MyLocation>({ state: 'off' });

  const turnOn = useCallback(async () => {
    setLocation({ state: 'loading' });
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocation({ state: 'failed', message: '위치 권한을 허용하면 가까운 순으로 볼 수 있어요.' });
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocation({ state: 'on', latitude: coords.latitude, longitude: coords.longitude });
    } catch {
      setLocation({ state: 'failed', message: '지금 위치를 가져오지 못했어요.' });
    }
  }, []);

  const turnOff = useCallback(() => setLocation({ state: 'off' }), []);

  return { location, turnOn, turnOff };
}
