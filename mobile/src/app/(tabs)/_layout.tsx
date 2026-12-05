import { Tabs } from 'expo-router/tabs';

import { BottomTabBar } from '@/components/BottomTabBar';
import { useAuth } from '@/state/Auth';
import { colors } from '@/theme';

export default function TabLayout() {
  const { ready, signedIn, openLogin } = useAuth();

  /** 로그인 전에 SAVED · MY를 누르면 탭을 바꾸지 않고 로그인 창을 띄운다. 로그인하면 그 탭으로 간다. */
  const loginWall = (href: '/saved' | '/my') => ({
    tabPress: (event: { preventDefault: () => void }) => {
      if (!ready || signedIn) return;
      event.preventDefault();
      openLogin(href);
    },
  });

  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="events" />
      <Tabs.Screen name="saved" listeners={loginWall('/saved')} />
      <Tabs.Screen name="my" listeners={loginWall('/my')} />
      {/* 아래 탭 막대에는 버튼이 없지만, 막대는 그대로 보이는 화면.
          href: null로 숨기면 주소로 열리지 않으므로, 버튼은 BottomTabBar에서 BOTTOM_TABS만 그려서 뺀다. */}
      <Tabs.Screen name="notifications" />
    </Tabs>
  );
}
