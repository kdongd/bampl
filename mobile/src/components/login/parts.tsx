import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Touchable } from '@/components/Touchable';
import type { SocialProvider } from '@/auth/types';
import { useText } from '@/i18n';

/** 로그인 화면 색 — 흰 바탕에 검은 버튼, 소셜 버튼은 각 회사 색 */
export const loginColors = {
  ink: '#222222',
  copy: '#555555',
  hint: '#626262',
  field: '#CCCCCC',
  circle: '#E5E5E5',
  divider: '#DDDDDD',
  error: '#9A331C',
  badge: '#414141',
} as const;

export const SOCIAL_BUTTONS: { id: SocialProvider; color: string; ink: string; border: string }[] = [
  { id: 'google', color: '#FFFFFF', ink: '#222222', border: '#DEDEDE' },
  { id: 'kakao', color: '#FEE500', ink: '#191919', border: '#FEE500' },
  { id: 'naver', color: '#4AA255', ink: '#FFFFFF', border: '#4AA255' },
];

/** 로그인 창 틀: 위에 뒤로 · 닫기 동그라미, 아래는 키보드에 밀려 올라가는 내용 */
export function LoginFrame({
  onBack,
  onClose,
  busy,
  children,
}: {
  onBack?: () => void;
  onClose: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // 아이폰은 로그인 창이 화면 전체를 덮는 창으로 떠서 상태 표시줄 높이를 직접 비운다 (안드로이드 · 웹은 바깥 화면이 이미 비움)
  const top = Platform.OS === 'ios' ? insets.top : 0;
  const t = useText().account.login;
  return (
    <View style={[styles.safe, { paddingTop: top, paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        {onBack && (
          <Touchable label={t.back} disabled={busy} onPress={onBack} style={styles.circle}>
            <Ionicons name="chevron-back" size={23} color={loginColors.ink} />
          </Touchable>
        )}
        <View style={styles.spacer} />
        <Touchable label={t.close} disabled={busy} onPress={onClose} style={styles.circle}>
          <Ionicons name="close-outline" size={30} color={loginColors.ink} />
        </Touchable>
      </View>
      <KeyboardAvoidingView style={styles.spacer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** 소셜 로그인 버튼 — 왼쪽에 회사 표시, 마지막에 쓴 수단이면 오른쪽에 "최근 로그인" */
export function SocialButton({
  provider,
  recent,
  disabled,
  onPress,
}: {
  provider: (typeof SOCIAL_BUTTONS)[number];
  recent: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useText().account.login;
  const label = t.social[provider.id];
  return (
    <Touchable
      label={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, { backgroundColor: provider.color, borderColor: provider.border }]}>
      {provider.id === 'kakao' ? (
        <Ionicons name="chatbubble" size={23} color={provider.ink} style={styles.mark} />
      ) : (
        <Text style={[styles.mark, styles.letter, { color: provider.id === 'google' ? '#4285F4' : provider.ink }]}>
          {provider.id === 'naver' ? 'N' : 'G'}
        </Text>
      )}
      <Text style={[styles.buttonText, { color: provider.ink }]}>{label}</Text>
      {recent && <Text style={styles.badge}>{t.recent}</Text>}
    </Touchable>
  );
}

/** 검은 큰 버튼 (로그인 · 가입하기 등) */
export function PrimaryButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Touchable label={label} disabled={disabled} onPress={onPress} style={[styles.button, styles.primary, disabled && styles.dim]}>
      <Text style={[styles.buttonText, styles.primaryText]}>{label}</Text>
    </Touchable>
  );
}

/** 글자만 있는 작은 버튼 (이메일 가입 · 코드 다시 받기 등) */
export function TextButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Touchable label={label} disabled={disabled} onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </Touchable>
  );
}

export function LinkDivider() {
  return <View style={styles.divider} />;
}

/** 이름표 + 입력 칸 */
export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor="#9A9A9A"
        style={styles.field}
        {...input}
      />
    </>
  );
}

export function FormTitle({ title, copy }: { title: string; copy?: string }) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {copy && <Text style={styles.copy}>{copy}</Text>}
    </>
  );
}

/** 에러 한 줄 + 처리 중 표시 */
export function Status({ error, busy, notice }: { error: string; busy: boolean; notice?: string }) {
  const t = useText().account.login;
  return (
    <>
      {!!notice && !error && <Text style={styles.notice}>{notice}</Text>}
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {busy && <ActivityIndicator accessibilityLabel={t.processing} color={loginColors.ink} style={styles.loading} />}
    </>
  );
}

export function ShowPasswordHint() {
  const t = useText().account.login;
  return (
    <View style={styles.hintRow}>
      <Feather name="info" size={13} color={loginColors.hint} />
      <Text style={styles.hint}>{t.passwordHint}</Text>
    </View>
  );
}

export const loginStyles = StyleSheet.create({
  // 로고는 버튼 바로 위에 붙이고, 버튼 묶음이 화면 가운데쯤 오도록 위아래 빈칸을 나눈다
  hero: { flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center', minHeight: 90, paddingBottom: 52 },
  logo: { color: loginColors.ink, fontSize: 43, fontWeight: '900', fontStyle: 'italic', letterSpacing: -2 },
  actions: { gap: 10 },
  links: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  hint: { textAlign: 'center', fontSize: 12, color: loginColors.hint },
  form: { paddingTop: 48, gap: 8 },
  footer: { flexGrow: 1.5, minHeight: 25 },
  row: { flexDirection: 'row', justifyContent: 'flex-end' },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  top: { height: 52, flexDirection: 'row', paddingHorizontal: 16, alignItems: 'center' },
  spacer: { flex: 1 },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: loginColors.circle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flexGrow: 1, width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: 16 },
  button: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#171717' },
  mark: { position: 'absolute', left: 16 },
  letter: { fontSize: 22, fontWeight: '900' },
  badge: {
    position: 'absolute',
    right: 8,
    fontSize: 10,
    color: '#FFFFFF',
    backgroundColor: loginColors.badge,
    paddingHorizontal: 5,
    paddingVertical: 4,
    borderRadius: 5,
    overflow: 'hidden',
  },
  primary: { marginTop: 16, backgroundColor: loginColors.ink },
  primaryText: { color: '#FFFFFF' },
  dim: { opacity: 0.45 },
  link: { minHeight: 44, paddingHorizontal: 5, justifyContent: 'center' },
  linkText: { fontSize: 15, fontWeight: '600', color: '#171717' },
  divider: { width: 1, height: 12, backgroundColor: loginColors.divider },
  label: { fontSize: 14, fontWeight: '600', marginTop: 10, color: loginColors.ink },
  field: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: loginColors.field,
    fontSize: 16,
    color: loginColors.ink,
  },
  title: { fontSize: 27, fontWeight: '700', color: loginColors.ink, marginBottom: 16 },
  copy: { fontSize: 15, lineHeight: 23, color: loginColors.copy, marginBottom: 4 },
  error: { color: loginColors.error, fontSize: 14, marginVertical: 12, textAlign: 'center' },
  notice: { color: loginColors.hint, fontSize: 14, marginVertical: 12, textAlign: 'center' },
  loading: { marginTop: 10 },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  hint: { fontSize: 12, color: loginColors.hint },
});
