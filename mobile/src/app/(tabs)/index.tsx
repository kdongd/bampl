import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native';
import { TabBar, TabView } from 'react-native-tab-view';

import { HomeHeader } from '@/components/home/HomeHeader';
import { ExplorePage, HOME_PAGES, RankingPage, RecommendPage, type HomePageKey } from '@/components/home/HomePages';
import { SideMenu } from '@/components/home/SideMenu';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding, typography } from '@/theme';

const PAGES: Record<HomePageKey, () => React.JSX.Element> = {
  recommend: RecommendPage,
  ranking: RankingPage,
  explore: ExplorePage,
};

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const { keyword, setKeyword } = useVenueSearch();
  const [menuOpen, setMenuOpen] = useState(false);

  const showPage = (key: HomePageKey) => setIndex(HOME_PAGES.findIndex((page) => page.key === key));

  const menu = [
    { key: 'home', label: '홈', onPress: () => showPage('recommend') },
    { key: 'ranking', label: '이달의 핫플', onPress: () => showPage('ranking') },
    { key: 'explore', label: '업종별 매장 탐색', onPress: () => showPage('explore') },
    { key: 'notifications', label: '알림', onPress: () => router.push('/notifications') },
    { key: 'saved', label: '세이브', onPress: () => router.navigate('/saved') },
  ];

  return (
    <View style={styles.screen}>
      <HomeHeader
        query={keyword}
        onChangeQuery={(text) => {
          setKeyword(text);
          showPage('explore');
        }}
        onOpenMenu={() => {
          Keyboard.dismiss();
          setMenuOpen(true);
        }}
        onOpenNotifications={() => router.push('/notifications')}
        onOpenSaved={() => router.navigate('/saved')}
      />

      <TabView
        navigationState={{ index, routes: HOME_PAGES.map(({ key, title }) => ({ key, title })) }}
        onIndexChange={setIndex}
        initialLayout={{ width }}
        onSwipeStart={Keyboard.dismiss}
        renderScene={({ route }) => {
          const Page = PAGES[route.key as HomePageKey];
          return <Page />;
        }}
        renderTabBar={(props) => (
          <TabBar
            {...props}
            scrollEnabled
            gap={12}
            activeColor={colors.ink}
            inactiveColor={colors.muted}
            style={styles.tabs}
            contentContainerStyle={styles.tabsContent}
            tabStyle={styles.tab}
            indicatorStyle={styles.indicator}
            onTabPress={() => Keyboard.dismiss()}
          />
        )}
        commonOptions={{ labelStyle: typography.tabLabel }}
      />

      <SideMenu open={menuOpen} items={menu} onClose={() => setMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  tabs: {
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabsContent: { paddingHorizontal: screenPadding },
  tab: { width: 'auto', minHeight: 44, paddingHorizontal: 4 },
  indicator: { height: 2, backgroundColor: colors.ink },
});
