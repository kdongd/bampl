import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Me } from '@/api/auth';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { BackHeader } from '@/components/Headers';
import { Avatar } from '@/components/my/Avatar';
import { LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { PROVIDER_NAMES } from '@/format/account';
import { useProfileImage } from '@/hooks/useProfileImage';
import { useSocialAccounts } from '@/hooks/useSocialAccounts';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding, typography } from '@/theme';

const AVATAR_SIZE = 96;

/** 아래 시트가 내려가는 시간보다 조금 길게 */
const SHEET_CLOSE_MS = 450;

/** 연결 상태를 보여 줄 소셜 로그인 순서 */
const PROVIDERS: Me['providers'] = ['KAKAO', 'NAVER', 'GOOGLE'];

/** 프로필 관리: 프로필 사진 · 프로필 정보(닉네임) · 계정 정보(이메일 · 로그인 수단 · 연결된 소셜 계정) */
export default function ProfileScreen() {
  const { me } = useAuth();
  const photo = useProfileImage();
  const social = useSocialAccounts(me);
  const [sheetOpen, setSheetOpen] = useState(false);

  // 시트가 닫히는 중에 앨범 창을 띄우면 iOS가 무시해서, 닫히는 움직임이 끝난 뒤에 실행한다
  const choose = (action: () => Promise<void>) => {
    setSheetOpen(false);
    setTimeout(() => void action(), SHEET_CLOSE_MS);
  };

  return (
    <View style={styles.screen}>
      <BackHeader title="프로필 관리" />
      {!me ? (
        <LoadingView />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Touchable
            label="프로필 사진 편집"
            disabled={photo.busy}
            onPress={() => setSheetOpen(true)}
            style={styles.avatar}>
            <Avatar uri={me.profileImageUrl} size={AVATAR_SIZE} />
            <View style={styles.editBand}>
              {photo.busy ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={styles.editText}>편집</Text>
              )}
            </View>
          </Touchable>
          {!!photo.error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {photo.error}
            </Text>
          )}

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
          {PROVIDERS.map((provider) => {
            const linked = me.providers.includes(provider);
            return (
              <Row
                key={provider}
                label={PROVIDER_NAMES[provider]}
                value={linked ? '연결됨' : '연결 안 됨'}
                placeholder={!linked}
                action={{
                  label: linked ? '해제' : '연결',
                  busy: social.busy === provider,
                  disabled: social.busy !== null,
                  onPress: () => void (linked ? social.disconnect(provider) : social.connect(provider)),
                }}
              />
            );
          })}
          {!!social.error && (
            <Text accessibilityRole="alert" style={[styles.error, styles.socialError]}>
              {social.error}
            </Text>
          )}
        </ScrollView>
      )}

      <BottomSheet open={sheetOpen} title="프로필 사진" onClose={() => setSheetOpen(false)}>
        <SheetOption label="앨범에서 고르기" selected={false} onPress={() => choose(photo.pickFromLibrary)} />
        {me?.profileImageUrl && (
          <SheetOption label="기본 이미지로 바꾸기" selected={false} onPress={() => choose(photo.resetToDefault)} />
        )}
      </BottomSheet>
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
  /** 있으면 오른쪽 끝에 작은 버튼 (예: 연결 · 해제) */
  action?: { label: string; busy: boolean; disabled: boolean; onPress: () => void };
};

/** 왼쪽 이름 · 오른쪽 값 한 줄 */
function Row({ label, value, placeholder, onPress, action }: RowProps) {
  const body = (
    <>
      <Text style={styles.label}>{label}</Text>
      <Text numberOfLines={1} style={[styles.value, placeholder && styles.placeholder]}>
        {value}
      </Text>
      {onPress && <Feather name="chevron-right" size={18} color={colors.muted} />}
      {action && (
        <Touchable
          label={`${label} ${action.label}`}
          disabled={action.disabled}
          onPress={action.onPress}
          style={styles.action}>
          {action.busy ? (
            <ActivityIndicator size="small" color={colors.ink} />
          ) : (
            <Text style={styles.actionText}>{action.label}</Text>
          )}
        </Touchable>
      )}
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
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignSelf: 'center',
    marginTop: 24,
    overflow: 'hidden',
  },
  /** 사진 아래쪽을 덮는 검은 띠 '편집' */
  editBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  editText: { fontSize: 12, fontWeight: '700', color: colors.onAccent },
  error: { marginTop: 10, textAlign: 'center', fontSize: 13, color: colors.danger },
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
  action: {
    minWidth: 52,
    height: 32,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  actionText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  socialError: { textAlign: 'left' },
});
