import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { getPublicProfile, publicProfileKey } from '@/api/users';
import { ActionButton } from '@/components/ActionButton';
import { BackHeader } from '@/components/Headers';
import { IconMessage } from '@/components/IconMessage';
import { Avatar } from '@/components/my/Avatar';
import { ProfileSkeleton } from '@/components/Skeleton';
import { ErrorView } from '@/components/StateView';
import { joinedText } from '@/format/account';
import { useText } from '@/i18n';
import { colors, screenPadding } from '@/theme';

/** 공개 프로필: 프로필 공유 링크로 여는 화면. 사진 · 닉네임 · 가입한 달 · 리뷰 수 · 저장한 매장 수 */
export default function PublicProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const profile = useQuery({ queryKey: publicProfileKey(userId), queryFn: () => getPublicProfile(userId) });
  const account = useText().account;
  const t = account.publicProfile;
  const notFound = profile.error instanceof ApiError && profile.error.status === 404;

  return (
    <View style={styles.screen}>
      <BackHeader title={t.title} />
      {profile.isPending ? (
        <ProfileSkeleton />
      ) : notFound ? (
        <IconMessage
          icon="user-x"
          message={t.notFound}
          action={{ label: t.browse, onPress: () => router.replace('/') }}
        />
      ) : profile.isError ? (
        <ErrorView message={t.loadFailed} onRetry={() => profile.refetch()} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Avatar uri={profile.data.profileImageUrl} size={96} />
          <Text accessibilityRole="header" numberOfLines={1} style={styles.name}>
            {profile.data.nickname ?? account.member}
          </Text>
          <Text style={styles.joined}>{joinedText(profile.data.joinedMonth, account)}</Text>

          <View style={styles.stats}>
            <Stat count={profile.data.reviewCount} label={t.reviews} />
            <View style={styles.statLine} />
            <Stat count={profile.data.saveCount} label={t.saves} />
          </View>

          <View style={styles.cta}>
            <ActionButton label={t.explore} icon="moon" onPress={() => router.replace('/')} />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function Stat({ count, label }: { count: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label} ${count}`} style={styles.stat}>
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { alignItems: 'center', paddingHorizontal: screenPadding, paddingTop: 28, paddingBottom: 40 },
  name: { marginTop: 14, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, color: colors.ink },
  joined: { marginTop: 4, fontSize: 13, color: colors.muted },
  stats: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  stat: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12 },
  statLine: { width: StyleSheet.hairlineWidth, height: 36, backgroundColor: colors.line },
  statCount: { fontSize: 18, fontWeight: '800', color: colors.ink },
  statLabel: { fontSize: 12, color: colors.muted },
  cta: { alignSelf: 'stretch', marginTop: 28 },
});
