import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { getPublicProfile, publicProfileKey } from '@/api/users';
import { ActionButton } from '@/components/ActionButton';
import { BackHeader } from '@/components/Headers';
import { IconMessage } from '@/components/IconMessage';
import { Avatar } from '@/components/my/Avatar';
import { ErrorView, LoadingView } from '@/components/StateView';
import { joinedText } from '@/format/account';
import { colors, screenPadding } from '@/theme';

/** 공개 프로필: 프로필 공유 링크로 여는 화면. 사진 · 닉네임 · 가입한 달 · 리뷰 수 · 저장한 매장 수 */
export default function PublicProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const profile = useQuery({ queryKey: publicProfileKey(userId), queryFn: () => getPublicProfile(userId) });
  const notFound = profile.error instanceof ApiError && profile.error.status === 404;

  return (
    <View style={styles.screen}>
      <BackHeader title="프로필" />
      {profile.isPending ? (
        <LoadingView />
      ) : notFound ? (
        <IconMessage
          icon="user-x"
          message="탈퇴했거나 없는 회원이에요."
          action={{ label: '밤플 둘러보기', onPress: () => router.replace('/') }}
        />
      ) : profile.isError ? (
        <ErrorView message="프로필을 불러오지 못했어요." onRetry={() => profile.refetch()} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Avatar uri={profile.data.profileImageUrl} size={96} />
          <Text accessibilityRole="header" numberOfLines={1} style={styles.name}>
            {profile.data.nickname ?? '밤플 회원'}
          </Text>
          <Text style={styles.joined}>{joinedText(profile.data.joinedMonth)}</Text>

          <View style={styles.stats}>
            <Stat count={profile.data.reviewCount} label="작성한 리뷰" />
            <View style={styles.statLine} />
            <Stat count={profile.data.saveCount} label="저장한 매장" />
          </View>

          <View style={styles.cta}>
            <ActionButton label="밤플에서 서울의 밤 둘러보기" icon="moon" onPress={() => router.replace('/')} />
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
