import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import type { Neighborhood } from '@/api/venues';

/** 최근 본 매장 한 칸에 보여 줄 만큼만 기억한다 */
export type RecentVenue = {
  id: number;
  name: string;
  categoryLabel: string;
  neighborhood: Neighborhood;
  thumbnailUrl: string | null;
};

const KEY = 'bampl.recentVenues';
export const RECENT_MAX = 20;

/** 방금 본 매장을 맨 앞에 두고, 같은 매장은 한 번만, 최대 max개 */
export function pushRecent(list: RecentVenue[], venue: RecentVenue, max = RECENT_MAX): RecentVenue[] {
  return [venue, ...list.filter((item) => item.id !== venue.id)].slice(0, max);
}

let items: RecentVenue[] = [];
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const save = () => void AsyncStorage.setItem(KEY, JSON.stringify(items)).catch(() => undefined);

function load() {
  loading ??= AsyncStorage.getItem(KEY)
    .then((text) => {
      const stored = text ? (JSON.parse(text) as RecentVenue[]) : [];
      // 불러오는 사이에 본 매장이 있으면 그게 앞에 온다
      items = stored.reduceRight((list, venue) => (list.some((v) => v.id === venue.id) ? list : [...list, venue]), items).slice(0, RECENT_MAX);
      emit();
    })
    .catch(() => undefined);
  return loading;
}

/** 매장 상세를 열면 부른다. 이 기기에만 남는다 (서버에 보내지 않음) */
export function addRecentVenue(venue: RecentVenue) {
  void load();
  items = pushRecent(items, venue);
  emit();
  save();
}

/** 로그아웃 · 탈퇴하면 지운다 */
export function clearRecentVenues() {
  items = [];
  emit();
  void AsyncStorage.removeItem(KEY).catch(() => undefined);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => items;

export function useRecentVenues(): RecentVenue[] {
  useEffect(() => {
    void load();
  }, []);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
