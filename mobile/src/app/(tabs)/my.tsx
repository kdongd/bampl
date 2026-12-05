import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Share, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getMySavedEvents, MY_EVENT_SAVES_KEY } from '@/api/events';
import { getMyReviews, getMySaves, MY_REVIEWS_KEY, MY_SAVES_KEY } from '@/api/venues';
import { IconMessage } from '@/components/IconMessage';
import { Avatar } from '@/components/my/Avatar';
import { MenuRow } from '@/components/my/MenuRow';
import { RecentVenueCard } from '@/components/my/RecentVenueCard';
import { ProfileSkeleton } from '@/components/Skeleton';
import { Touchable } from '@/components/Touchable';
import { loginMethods } from '@/format/account';
import { text, useText } from '@/i18n';
import { useAuth } from '@/state/Auth';
import { clearRecentVenues, useRecentVenues } from '@/state/recentVenues';
import { colors, screenPadding, touchSize, typography } from '@/theme';

/** 최근 본 매장 가로 줄에 보여 줄 개수 */
const RECENT_PREVIEW = 10;

/**
 * 마이페이지: 프로필 · 내 활동 요약(저장 매장 · 저장 행사 · 최근 본 매장) · 최근 본 매장 · 나의 활동 · 로그아웃 · 앱 버전.
 * 맨 위 바(닉네임 · 설정)는 스크롤 밖에 두어 내려도 위에 붙어 있다. 계정 정보와 탈퇴는 설정 화면에 있다.
 */
export default function MyScreen() {
  const { ready, signedIn, me, signOut, openLogin } = useAuth();
  const [busy, setBusy] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const saves = useQuery({ queryKey: MY_SAVES_KEY, queryFn: getMySaves, enabled: signedIn });
  const eventSaves = useQuery({ queryKey: MY_EVENT_SAVES_KEY, queryFn: getMySavedEvents, enabled: signedIn });
  const reviews = useQuery({ queryKey: MY_REVIEWS_KEY, queryFn: getMyReviews, enabled: signedIn });
  const recent = useRecentVenues();
  const account = useText().account;
  const t = account.my;

  const logout = async () => {
    setBusy(true);
    await signOut().catch(() => undefined);
    clearRecentVenues();
    setBusy(false);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, scrolled && styles.headerLine]}>
        <Text accessibilityRole="header" numberOfLines={1} style={[typography.pageTitle, styles.headerTitle]}>
          {me?.nickname ?? t.title}
        </Text>
        <Touchable label={t.partnerInfo} role="link" style={styles.more}
          onPress={() => void Linking.openURL('https://bampl.kr/partner')}>
          <Text style={styles.moreText}>{t.partnerInfo}</Text>
        </Touchable>
        {me && (
          <Touchable label={t.settings} onPress={() => router.push('/settings')} style={styles.iconButton}>
            <Feather name="settings" size={22} color={colors.icon} />
          </Touchable>
        )}
      </View>

      {!ready || (signedIn && !me) ? (
        <ProfileSkeleton />
      ) : !me ? (
        <IconMessage
          icon="user"
          message={t.signedOut}
          action={{ label: t.loginOrSignup, onPress: () => openLogin('/my') }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          scrollEventThrottle={32}
          onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 4)}>
          <View style={styles.profile}>
            <Avatar uri={me.profileImageUrl} size={60} />
            <View style={styles.profileText}>
              <Text numberOfLines={1} style={styles.name}>
                {me.nickname ?? me.email ?? account.member}
              </Text>
              <Text numberOfLines={1} style={styles.muted}>
                {me.nickname && me.email ? me.email : t.memberLine(me.role === 'ADMIN', loginMethods(me, account))}
              </Text>
            </View>
          </View>
          <View style={styles.profileButtons}>
            <Touchable label={t.editProfile} onPress={() => router.push('/profile')} style={styles.profileButton}>
              <Text style={styles.profileButtonText}>{t.editProfile}</Text>
            </Touchable>
            <Touchable
              label={t.shareProfile}
              onPress={() => void shareProfile(me.id, me.nickname)}
              style={styles.profileButton}>
              <Text style={styles.profileButtonText}>{t.shareProfile}</Text>
            </Touchable>
          </View>

          <View style={styles.stats}>
            <Stat icon="bookmark" count={saves.data?.length} label={t.savedVenues} onPress={() => router.navigate('/saved')} />
            <View style={styles.statLine} />
            <Stat
              icon="calendar"
              count={eventSaves.data?.length}
              label={t.savedEvents}
              onPress={() => router.navigate('/saved')}
            />
            <View style={styles.statLine} />
            <Stat icon="clock" count={recent.length} label={t.recentVenues} onPress={() => router.push('/recent')} />
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text accessibilityRole="header" style={typography.sectionTitle}>
                {t.recentVenues}
              </Text>
              {recent.length > 0 && (
                <Touchable label={t.seeAllRecent} role="link" onPress={() => router.push('/recent')} style={styles.more}>
                  <Text style={styles.moreText}>{t.seeAll}</Text>
                  <Feather name="chevron-right" size={15} color={colors.muted} />
                </Touchable>
              )}
            </View>
            {recent.length === 0 ? (
              <Text style={[typography.empty, styles.inset]}>{t.noRecent}</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
                {recent.slice(0, RECENT_PREVIEW).map((venue) => (
                  <RecentVenueCard key={venue.id} venue={venue} width={124} />
                ))}
              </ScrollView>
            )}
          </View>

          <View style={[styles.section, styles.inset]}>
            <Text accessibilityRole="header" style={[typography.sectionTitle, styles.listTitle]}>
              {t.activity}
            </Text>
            <MenuRow
              icon="edit-3"
              label={t.myReviews}
              value={reviews.data ? `${reviews.data.length}` : undefined}
              onPress={() => router.push('/my-reviews')}
            />
          </View>

          <View style={[styles.footer, styles.inset]}>
            <Touchable label={t.logout} disabled={busy} onPress={logout} style={styles.logout}>
              <Text style={styles.logoutText}>{t.logout}</Text>
            </Touchable>
            <Text style={typography.meta}>{t.appVersion(Constants.expoConfig?.version ?? '-')}</Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

/** 프로필 공유: 내 공개 프로필 화면 링크를 보낸다 */
async function shareProfile(userId: number, nickname: string | null) {
  const url = Linking.createURL(`/users/${userId}`);
  const t = text().account.my;
  const message = nickname ? t.shareText(nickname) : t.shareTextAnonymous;
  await Share.share({ message: `${message}\n${url}` }).catch(() => undefined);
}

type StatProps = {
  icon: ComponentProps<typeof Feather>['name'];
  /** 불러오는 중이면 undefined */
  count: number | undefined;
  label: string;
  onPress: () => void;
};

/** 내 활동 요약 한 칸: 라인 아이콘 · 굵은 개수 · 이름 */
function Stat({ icon, count, label, onPress }: StatProps) {
  return (
    <Touchable label={`${label} ${count ?? ''}`} onPress={onPress} style={styles.stat}>
      <Feather name={icon} size={22} color={colors.ink} />
      <Text style={styles.statCount}>{count ?? '-'}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: screenPadding,
    paddingRight: 6,
    paddingTop: 12,
    paddingBottom: 9,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  /** 내리면 바 아래에 얇은 줄이 생겨 내용과 나뉜다 */
  headerLine: { borderColor: colors.line },
  headerTitle: { flex: 1, marginRight: 8 },
  iconButton: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 36 },
  inset: { paddingHorizontal: screenPadding },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: screenPadding, paddingVertical: 12 },
  profileText: { flex: 1, gap: 4 },
  name: { fontSize: 18, fontWeight: '700', letterSpacing: -0.4, color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
  profileButtons: { flexDirection: 'row', gap: 8, paddingHorizontal: screenPadding },
  profileButton: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  profileButtonText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: screenPadding,
    marginTop: 8,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  stat: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12 },
  statLine: { width: StyleSheet.hairlineWidth, height: 44, backgroundColor: colors.line },
  statCount: { fontSize: 18, fontWeight: '800', color: colors.ink },
  statLabel: { fontSize: 12, color: colors.muted },
  section: { paddingTop: 24 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: screenPadding,
    paddingRight: 6,
    marginBottom: 4,
  },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, height: touchSize, paddingHorizontal: 10 },
  moreText: { fontSize: 13, color: colors.muted },
  rail: { paddingHorizontal: screenPadding, gap: 10 },
  listTitle: { marginBottom: 2 },
  footer: { marginTop: 28, gap: 6, alignItems: 'flex-start' },
  logout: { minHeight: touchSize, justifyContent: 'center' },
  logoutText: { fontSize: 15, fontWeight: '600', color: colors.ink, textDecorationLine: 'underline' },
});
