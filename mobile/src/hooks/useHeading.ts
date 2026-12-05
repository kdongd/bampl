import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** 이 각도보다 적게 돌면 무시한다 (지도에 너무 자주 알리지 않게) */
const MIN_CHANGE = 2;

/**
 * 폰이 향한 방향 (북쪽 0°, 시계 방향). 지도의 내 위치 점에 빛으로 보여 준다.
 * 위치 권한이 있을 때만 앱에서 동작하고, 웹이나 권한이 없으면 null.
 */
export function useHeading(enabled: boolean): number | null {
  const [heading, setHeading] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let subscription: Location.LocationSubscription | undefined;
    let cancelled = false;
    let last: number | null = null;

    Location.watchHeadingAsync(({ trueHeading, magHeading }) => {
      const value = Math.round(trueHeading >= 0 ? trueHeading : magHeading);
      // 359° → 1° 처럼 북쪽을 넘을 때도 실제로 돈 각도로 비교한다
      const diff = last === null ? 360 : Math.abs(((value - last + 540) % 360) - 180);
      if (diff < MIN_CHANGE) return;
      last = value;
      setHeading(value);
    })
      .then((watch) => {
        if (cancelled) watch.remove();
        else subscription = watch;
      })
      .catch(() => {
        // 나침반이 없는 기기 — 빛 없이 점만 보인다
      });

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled]);

  return heading;
}
