import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Me } from '@/api/auth';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { BackHeader } from '@/components/Headers';
import { Avatar } from '@/components/my/Avatar';
import { ProfileSkeleton } from '@/components/Skeleton';
import { Touchable } from '@/components/Touchable';
import { useProfileImage } from '@/hooks/useProfileImage';
import { useSocialAccounts } from '@/hooks/useSocialAccounts';
import { useText } from '@/i18n';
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
  const account = useText().account;
  const t = account.profile;

  // 시트가 닫히는 중에 앨범 창을 띄우면 iOS가 무시해서, 닫히는 움직임이 끝난 뒤에 실행한다
  const choose = (action: () => Promise<void>) => {
    setSheetOpen(false);
    setTimeout(() => void action(), SHEET_CLOSE_MS);
  };

  return (
    <View style={styles.screen}>
      <BackHeader title={t.title} />
      {!me ? (
        <ProfileSkeleton />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Touchable
            label={t.editPhoto}
            disabled={photo.busy}
            onPress={() => setSheetOpen(true)}
            style={styles.avatar}>
            <Avatar uri={me.profileImageUrl} size={AVATAR_SIZE} />
            <View style={styles.editBand}>
              {photo.busy ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={styles.editText}>{t.edit}</Text>
              )}
            </View>
          </Touchable>
          {!!photo.error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {photo.error}
            </Text>
          )}

          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
            {t.info}
          </Text>
          <Row
            label={t.nickname}
            value={me.nickname ?? t.nicknameEmpty}
            placeholder={!me.nickname}
            onPress={() => router.push('/profile/nickname')}
          />

          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
            {t.account}
          </Text>
          <Row label={account.email} value={me.email ?? account.none} />
          <Row label={t.emailLogin} value={me.hasPassword ? t.inUse : t.notInUse} />

          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
            {t.linkedAccounts}
          </Text>
          {PROVIDERS.map((provider) => {
            const linked = me.providers.includes(provider);
            return (
              <Row
                key={provider}
                label={account.providers[provider]}
                value={linked ? t.linked : t.notLinked}
                placeholder={!linked}
                action={{
                  label: linked ? t.unlink : t.link,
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

      <BottomSheet open={sheetOpen} title={t.photo} onClose={() => setSheetOpen(false)}>
        <SheetOption label={t.pickFromLibrary} selected={false} onPress={() => choose(photo.pickFromLibrary)} />
        {me?.profileImageUrl && (
          <SheetOption label={t.resetPhoto} selected={false} onPress={() => choose(photo.resetToDefault)} />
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
