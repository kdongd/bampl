import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n';
import { AuthProvider } from '@/state/Auth';
import { VenueSearchProvider } from '@/state/VenueSearch';
import { colors } from '@/theme';

/**
 * 아이폰 홈 화면에 추가한 웹앱으로 열었을 때만 true.
 * (navigator.standalone은 iOS 사파리에만 있다)
 */
const isIosHomeScreenApp =
  Platform.OS === 'web' &&
  typeof navigator !== 'undefined' &&
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * iOS 홈 화면 웹앱은 상태바 아래까지 흐리게 덮는다(iOS 쪽 문제, WebKit 버그 301994).
 * 그 띠 아래로 화면을 조금 내려서 맨 위 칸이 뿌옇게 보이지 않게 한다.
 */
const HOME_SCREEN_TOP_GAP = isIosHomeScreenApp ? 16 : 0;

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }),
  );

  // 언어를 바꾸면 서버가 보낸 글자(업종 · 태그 등)를 그 언어로 다시 받는다
  const language = useLanguage();
  const shown = useRef(language);
  useEffect(() => {
    if (shown.current === language) return;
    shown.current = language;
    void queryClient.invalidateQueries();
  }, [language, queryClient]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <VenueSearchProvider>
              <SafeAreaView style={styles.root} edges={['top']}>
                <StatusBar style="dark" />
                <View style={[styles.root, { paddingTop: HOME_SCREEN_TOP_GAP }]}>
                  {/* 안쪽 화면은 책장 넘기듯 오른쪽에서 들어오고, 화면 어디서든 오른쪽으로 밀면 돌아간다. */}
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      animation: 'slide_from_right',
                      fullScreenGestureEnabled: true,
                      contentStyle: { backgroundColor: colors.background },
                    }}>
                    {/* 검색 화면은 옆에서 밀려오지 않고 그 자리에서 바로 바뀐다 */}
                    <Stack.Screen name="search" options={{ animation: 'fade', fullScreenGestureEnabled: false }} />
                    {/* 로그인 창은 아래에서 올라와 화면 전체를 덮는다 */}
                    <Stack.Screen
                      name="login"
                      options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', fullScreenGestureEnabled: false }}
                    />
                  </Stack>
                </View>
              </SafeAreaView>
            </VenueSearchProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
