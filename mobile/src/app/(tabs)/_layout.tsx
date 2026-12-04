import { Tabs } from 'expo-router/tabs';

import { BottomTabBar } from '@/components/BottomTabBar';
import { colors } from '@/theme';

export default function TabLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="events" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="my" />
      {/* 아래 탭 막대에는 버튼이 없지만, 막대는 그대로 보이는 화면.
          href: null로 숨기면 주소로 열리지 않으므로, 버튼은 BottomTabBar에서 BOTTOM_TABS만 그려서 뺀다. */}
      <Tabs.Screen name="notifications" />
    </Tabs>
  );
}
