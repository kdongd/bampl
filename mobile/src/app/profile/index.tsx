import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Me } from '@/api/auth';
import { BackHeader } from '@/components/Headers';
import { LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { PROVIDER_NAMES } from '@/format/account';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding, typography } from '@/theme';

/** 연결 상태를 보여 줄 소셜 로그인 순서 */
const PROVIDERS: Me['providers'] = ['KAKAO', 'NAVER', 'GOOGLE'];

/** 프로필 관리: 프로필 정보(닉네임) · 계정 정보(이메일 · 로그인 수단 · 연결된 소셜 계정) */
export default function ProfileScreen() {
  const { me } = useAuth();

  return (
    <View style={styles.screen}>
      <BackHeader title="프로필 관리" />
      {!me ? (
        <LoadingView />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.avatar}>
            <Feather name="user" size={44} color={colors.ink} />
          </View>

          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
            프로필 정보
          </Text>
          <Row
            label="닉네임"
            value={me.nickname ?? '정해 주세요'}
            placeholder={!me.nickname}
            onPress={() => router.push('/profile/nickname')}
          />

          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
            계정 정보
          </Text>
          <Row label="이메일" value={me.email ?? '없음'} />
          <Row label="이메일 로그인" value={me.hasPassword ? '사용 중' : '사용 안 함'} />

          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
            연결된 계정
          </Text>
          {PROVIDERS.map((provider) => (
            <Row
              key={provider}
              label={PROVIDER_NAMES[provider]}
              value={me.providers.includes(provider) ? '연결됨' : '연결 안 됨'}
              placeholder={!me.providers.includes(provider)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

type RowProps = {
  label: string;
  value: string;
  /** 값이 아직 없으면 옅게 */
  placeholder?: boolean;
  /** 있으면 누를 수 있는 줄 (오른쪽 화살표) */
  onPress?: () => void;
};

/** 왼쪽 이름 · 오른쪽 값 한 줄 */
function Row({ label, value, placeholder, onPress }: RowProps) {
  const body = (
    <>
      <Text style={styles.label}>{label}</Text>
      <Text numberOfLines={1} style={[styles.value, placeholder && styles.placeholder]}>
        {value}
      </Text>
      {onPress && <Feather name="chevron-right" size={18} color={colors.muted} />}
    </>
  );
  return onPress ? (
    <Touchable label={`${label} ${value}`} onPress={onPress} style={styles.row}>
      {body}
    </Touchable>
  ) : (
    <View accessible accessibilityLabel={`${label} ${value}`} style={styles.row}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingBottom: 40 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    backgroundColor: colors.panel,
  },
  title: { marginTop: 28, marginBottom: 4 },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  label: { fontSize: 15, color: colors.ink },
  value: { flex: 1, textAlign: 'right', fontSize: 15, color: colors.ink },
  placeholder: { color: colors.muted },
});
