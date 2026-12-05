import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { updateNickname } from '@/api/auth';
import { ApiError } from '@/api/client';
import { BackHeader } from '@/components/Headers';
import { Touchable } from '@/components/Touchable';
import { isValidNickname } from '@/format/account';
import { text, useText } from '@/i18n';
import { ME_KEY, useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

/** 닉네임 정하기 · 바꾸기 */
export default function NicknameScreen() {
  const { me } = useAuth();
  const queryClient = useQueryClient();
  const [nickname, setNickname] = useState(me?.nickname ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = useText().account.nickname;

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
      const messages = text().account.nickname;
      setError(e instanceof ApiError && e.status === 400 ? messages.rule : messages.saveFailed);
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <BackHeader title={t.title} />
      <View style={styles.content}>
        <Text style={styles.label}>{t.title}</Text>
        <TextInput
          value={nickname}
          onChangeText={(text) => {
            setNickname(text);
            setError('');
          }}
          placeholder={t.placeholder}
          placeholderTextColor={colors.muted}
          maxLength={12}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => valid && changed && !busy && void save()}
          accessibilityLabel={t.title}
          style={[styles.input, (!!error || (trimmed.length > 0 && !valid)) && styles.inputError]}
        />
        <Text accessibilityRole={error ? 'alert' : undefined} style={[styles.help, !!error && styles.helpError]}>
          {error || t.rule}
        </Text>
      </View>
      <View style={styles.bottom}>
        <Touchable
          label={t.save}
          disabled={!valid || !changed || busy}
          onPress={save}
          style={[styles.submit, (!valid || !changed || busy) && styles.submitOff]}>
          <Text style={styles.submitText}>{t.save}</Text>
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
