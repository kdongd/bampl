import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';

import { Touchable } from './Touchable';

type IconName = 'home' | 'location' | 'ticket' | 'bookmark' | 'person';

/** 탭 화면 파일 이름 → 아래 탭에 보일 글자 · 아이콘 */
export const BOTTOM_TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'HOME', icon: 'home' },
  map: { label: 'MAP', icon: 'location' },
  events: { label: 'EVENTS', icon: 'ticket' },
  saved: { label: 'SAVED', icon: 'bookmark' },
  my: { label: 'MY', icon: 'person' },
};

/**
 * 화면 아래에 떠 있는 둥근 탭 막대. 고른 탭은 채운 아이콘 + 옅은 바탕.
 * 알림처럼 탭에 없는 화면에서는 HOME을 고른 탭으로 보여 준다.
 */
export function BottomTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const current = state.routes[state.index]?.name;
  const activeName = current && BOTTOM_TABS[current] ? current : 'index';

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { marginBottom: Math.max(insets.bottom, 3) }]}>
      {state.routes.map((route) => {
        const tab = BOTTOM_TABS[route.name];
        if (!tab) return null;
        const active = route.name === activeName;

        const open = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!active && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Touchable
            key={route.key}
            role="tab"
            label={tab.label}
            selected={active}
            onPress={open}
            style={[styles.tab, active && styles.activeTab]}>
            <Ionicons name={active ? tab.icon : `${tab.icon}-outline`} size={30} color={colors.tabIcon} />
            <Text style={[styles.label, active && styles.activeLabel]}>{tab.label}</Text>
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginTop: 3,
    padding: 4,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
    shadowColor: '#111111',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    gap: 2,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: { backgroundColor: colors.tabActiveBackground },
  label: { fontSize: 10, fontWeight: '400', letterSpacing: 0.2, color: colors.tabLabel },
  activeLabel: { fontWeight: '500', color: colors.tabLabelActive },
});
