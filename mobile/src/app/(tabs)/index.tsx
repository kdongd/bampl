import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { TabView } from 'react-native-tab-view';

import { HomeHeader } from '@/components/home/HomeHeader';
import {
  HOME_PAGES,
  NewVenuesPage,
  RecommendPage,
  type HomePageKey,
} from '@/components/home/HomePages';
import { SideMenu } from '@/components/home/SideMenu';
import { Touchable } from '@/components/Touchable';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding, typography } from '@/theme';

/**
 * 화면은 메인 · NEW 둘. 추천과 랭킹 탭은 같은 메인 화면이고 맨 위 큰 사진 카드만 옆으로 넘어간다.
 * NEW로 갈 때는 화면 전체가 그 자리에서 바로 바뀐다.
 */
const SCENES = [{ key: 'main' }, { key: 'newest' }];

/** 위 탭 번호 → 화면 번호 (추천 · 랭킹 → 메인) */
const sceneOf = (tab: number) => Math.max(0, tab - 1);

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const { keyword, setKeyword } = useVenueSearch();

  const showPage = (key: HomePageKey) => setIndex(HOME_PAGES.findIndex((page) => page.key === key));

  const menu = [
    { key: 'home', label: '홈', onPress: () => showPage('recommend') },
    { key: 'ranking', label: '랭킹', onPress: () => showPage('ranking') },
    { key: 'newest', label: 'NEW', onPress: () => showPage('newest') },
    { key: 'map', label: '지도에서 매장 찾기', onPress: () => router.navigate('/map') },
    { key: 'notifications', label: '알림', onPress: () => router.push('/notifications') },
    { key: 'saved', label: '세이브', onPress: () => router.navigate('/saved') },
  ];

  return (
    <View style={styles.screen}>
      <HomeHeader
        query={keyword}
        onChangeQuery={setKeyword}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenNotifications={() => router.push('/notifications')}
        onOpenSaved={() => router.navigate('/saved')}
      />

      <TabView
        navigationState={{ index: sceneOf(index), routes: SCENES }}
        // 메인과 NEW는 화면 구성이 많이 달라서, 옆으로 밀며 넘기지 않고 위 탭을 누르면 그 자리에서 바로 바뀐다
        swipeEnabled={false}
        animationEnabled={false}
        onIndexChange={(scene) => setIndex(scene === 0 ? 0 : scene + 1)}
        initialLayout={{ width }}
        renderScene={({ route }) => {
          switch (route.key) {
            case 'main':
              return (
                <RecommendPage
                  lead={index === 1 ? 'hot' : 'pick'}
                  onOpenRanking={() => showPage('ranking')}
                  onOpenNewest={() => showPage('newest')}
                />
              );
            default:
              return <NewVenuesPage active={index === 2} />;
          }
        }}
        renderTabBar={() => (
          <View accessibilityRole="tablist" style={styles.tabs}>
            {HOME_PAGES.map((page, i) => (
              <Touchable
                key={page.key}
                label={page.title}
                role="tab"
                selected={i === index}
                onPress={() => setIndex(i)}
                style={styles.tab}>
                {/* 밑줄은 글자 폭만큼, 탭 칸 바닥에 붙인다 */}
                <View style={styles.label}>
                  <Text style={[typography.tabLabel, { color: i === index ? colors.ink : colors.muted }]}>{page.title}</Text>
                  <View style={[styles.indicator, i !== index && styles.indicatorHidden]} />
                </View>
              </Touchable>
            ))}
          </View>
        )}
      />

      <SideMenu open={menuOpen} items={menu} onClose={() => setMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: screenPadding,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  tab: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'flex-end' },
  label: { alignItems: 'stretch' },
  indicator: { height: 2, marginTop: 10, backgroundColor: colors.ink },
  indicatorHidden: { backgroundColor: 'transparent' },
});
