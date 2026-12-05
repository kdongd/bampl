import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { updateNickname } from '@/api/auth';
import { ApiError } from '@/api/client';
import { BackHeader } from '@/components/Headers';
import { Touchable } from '@/components/Touchable';
import { isValidNickname, NICKNAME_RULE } from '@/format/account';
import { ME_KEY, useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

/** 프로필 관리: 닉네임 정하기 · 바꾸기 */
export default function ProfileScreen() {
  const { me } = useAuth();
  const queryClient = useQueryClient();
  const [nickname, setNickname] = useState(me?.nickname ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const trimmed = nickname.trim();
  const valid = isValidNickname(trimmed);
  const changed = trimmed !== (me?.nickname ?? '');

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const updated = await updateNickname(trimmed);
      queryClient.setQueryData(ME_KEY, updated);
      router.back();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 400 ? NICKNAME_RULE : '저장하지 못했어요. 다시 시도해 주세요.');
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <BackHeader title="프로필 관리" />
      <View style={styles.content}>
        <Text style={styles.label}>닉네임</Text>
        <TextInput
          value={nickname}
          onChangeText={(text) => {
            setNickname(text);
            setError('');
          }}
          placeholder="닉네임을 입력해 주세요"
          placeholderTextColor={colors.muted}
          maxLength={12}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => valid && changed && !busy && void save()}
          accessibilityLabel="닉네임"
          style={[styles.input, (!!error || (trimmed.length > 0 && !valid)) && styles.inputError]}
        />
        <Text accessibilityRole={error ? 'alert' : undefined} style={[styles.help, !!error && styles.helpError]}>
          {error || NICKNAME_RULE}
        </Text>
      </View>
      <View style={styles.bottom}>
        <Touchable
          label="저장"
          disabled={!valid || !changed || busy}
          onPress={save}
          style={[styles.submit, (!valid || !changed || busy) && styles.submitOff]}>
          <Text style={styles.submitText}>저장</Text>
        </Touchable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: screenPadding, paddingTop: 24 },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink },
  input: {
    marginTop: 6,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.ink,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  inputError: { borderColor: colors.danger },
  help: { marginTop: 8, fontSize: 12, color: colors.muted },
  helpError: { color: colors.danger },
  bottom: { paddingHorizontal: screenPadding, paddingBottom: 24 },
  submit: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  submitOff: { opacity: 0.35 },
  submitText: { fontSize: 16, fontWeight: '700', color: colors.onAccent },
});
