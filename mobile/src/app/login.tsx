import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Text, View } from 'react-native';

import { exchangeSocial, linkSocial, login, resetPassword, sendEmailCode, signup, type LoginResponse } from '@/api/auth';
import { ApiError } from '@/api/client';
import { runSocialLogin, takeWebReturn, type SocialResult } from '@/auth/social';
import { loadLastMethod } from '@/auth/storage';
import type { LoginMethod, SocialProvider } from '@/auth/types';
import {
  Field,
  FormTitle,
  LinkDivider,
  LoginFrame,
  loginStyles,
  PrimaryButton,
  ShowPasswordHint,
  SOCIAL_BUTTONS,
  SocialButton,
  Status,
  TextButton,
} from '@/components/login/parts';
import { text, useText } from '@/i18n';
import { useAuth } from '@/state/Auth';

type Page = 'choose' | 'login' | 'signup' | 'reset' | 'link';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

/** 서버 에러를 화면에 보일 한 줄로 */
function messageOf(error: unknown): string {
  if (error instanceof ApiError) return error.errors[0]?.reason && error.code === 'INVALID_INPUT' ? error.errors[0].reason : error.message;
  return text().common.unknownError;
}

/**
 * 로그인 창 (예전 앱과 같은 모양).
 * 첫 화면: BAMPL 로고 · Google · 카카오 · 네이버 · 이메일 가입 | 이메일 로그인
 * 로그인하면 창을 닫고 next로 이동한다.
 */
export default function LoginScreen() {
  const params = useLocalSearchParams<{ next?: string }>();
  // 웹: 제공자 화면에 다녀왔으면 그 결과 (로그인 창이 처음 열릴 때 한 번)
  const [webReturn] = useState(takeWebReturn);
  const next = params.next ?? webReturn?.next;
  const { signIn } = useAuth();
  const account = useText().account;
  const t = account.login;
  const [page, setPage] = useState<Page>('choose');
  const [recent, setRecent] = useState<LoginMethod | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [link, setLink] = useState<{ ticket: string; email: string; provider: SocialProvider } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    loadLastMethod().then(setRecent).catch(() => undefined);
  }, []);

  const go = (target: Page) => {
    setError('');
    setNotice('');
    setPassword('');
    setCode('');
    setCodeSent(false);
    setPage(target);
  };

  // 안드로이드 뒤로 버튼: 안쪽 화면이면 첫 화면으로
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'choose') return false;
      go('choose');
      return true;
    });
    return () => sub.remove();
  }, [page]);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function finish(response: LoginResponse, method: LoginMethod) {
    await signIn(response, method);
    close();
    if (next) setTimeout(() => router.navigate(next as Href), 0);
  }

  async function completeSocial(result: SocialResult, provider: SocialProvider) {
    if ('error' in result) {
      const messages = text().account.login;
      setError(result.error === 'cancelled' ? messages.cancelled : messages.socialFailed);
      return;
    }
    try {
      await finish(await exchangeSocial(result.ticket), provider);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'LINK_REQUIRED') {
        setLink({ ticket: result.ticket, email: e.errors[0]?.reason ?? '', provider });
        go('link');
        return;
      }
      throw e;
    }
  }

  const social = (provider: SocialProvider) =>
    run(async () => completeSocial(await runSocialLogin(provider, next), provider));

  useEffect(() => {
    if (!webReturn) return;
    void Promise.resolve().then(() => run(() => completeSocial(webReturn.result, webReturn.provider)));
    // 처음 열릴 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkEmail = () => {
    const address = email.trim();
    if (!EMAIL_PATTERN.test(address)) throw new ApiError(400, 'CLIENT', text().account.login.checkEmail);
    return address;
  };
  const checkPassword = () => {
    if (!PASSWORD_PATTERN.test(password)) throw new ApiError(400, 'CLIENT', text().account.login.passwordRule);
  };

  const sendCode = (purpose: 'SIGNUP' | 'PASSWORD_RESET') =>
    run(async () => {
      await sendEmailCode(checkEmail(), purpose);
      setCodeSent(true);
      setNotice(text().account.login.codeSent);
    });

  const submit = () =>
    run(async () => {
      if (page === 'link' && link) {
        try {
          await finish(await linkSocial(link.ticket, password), link.provider);
        } catch (e) {
          if (e instanceof ApiError && e.code === 'LOGIN_FAILED') throw new ApiError(401, 'CLIENT', text().account.login.wrongPassword);
          if (e instanceof ApiError && e.code === 'UNAUTHORIZED') {
            go('choose');
            throw new ApiError(401, 'CLIENT', text().account.login.linkExpired);
          }
          throw e;
        }
        return;
      }
      const address = checkEmail();
      if (page === 'login') {
        if (!password) throw new ApiError(400, 'CLIENT', text().account.login.enterPassword);
        await finish(await login(address, password), 'email');
        return;
      }
      if (!/^\d{6}$/.test(code)) throw new ApiError(400, 'CLIENT', text().account.login.enterCode);
      checkPassword();
      if (page === 'signup') {
        await finish(await signup(address, password, code), 'email');
        return;
      }
      await resetPassword(address, code, password);
      await finish(await login(address, password), 'email');
    });

  if (page === 'choose') {
    return (
      <LoginFrame onClose={close} busy={busy}>
        <View style={loginStyles.hero}>
          <Text accessibilityRole="header" accessibilityLabel={t.logo} style={loginStyles.logo}>
            BAMPL
          </Text>
        </View>
        <View style={loginStyles.actions}>
          {SOCIAL_BUTTONS.map((provider) => (
            <SocialButton
              key={provider.id}
              provider={provider}
              recent={recent === provider.id}
              disabled={busy}
              onPress={() => social(provider.id)}
            />
          ))}
        </View>
        <View style={loginStyles.links}>
          <TextButton label={t.emailSignup} disabled={busy} onPress={() => go('signup')} />
          <LinkDivider />
          <TextButton label={t.emailLogin} disabled={busy} onPress={() => go('login')} />
        </View>
        {recent === 'email' && <Text style={loginStyles.hint}>{t.recentEmail}</Text>}
        <Status error={error} busy={busy} />
        <View style={loginStyles.footer} />
      </LoginFrame>
    );
  }

  const usesCode = page === 'signup' || page === 'reset';
  const purpose = page === 'signup' ? 'SIGNUP' : 'PASSWORD_RESET';
  const submitLabel = t.submit[page];

  return (
    <LoginFrame onBack={() => go('choose')} onClose={close} busy={busy}>
      <View style={loginStyles.form}>
        <FormTitle
          title={t.titles[page]}
          copy={
            page === 'link'
              ? t.linkCopy(link?.email ?? '')
              : page === 'reset'
                ? t.resetCopy
                : undefined
          }
        />
        {page !== 'link' && (
          <Field
            label={account.email}
            placeholder="name@example.com"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setCodeSent(false);
            }}
            keyboardType="email-address"
            autoComplete="email"
            editable={!busy}
          />
        )}

        {usesCode && !codeSent && (
          <PrimaryButton label={t.getCode} disabled={busy} onPress={() => sendCode(purpose)} />
        )}

        {usesCode && codeSent && (
          <>
            <Field
              label={t.code}
              placeholder={t.codePlaceholder}
              value={code}
              onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
            />
            <View style={loginStyles.row}>
              <TextButton label={t.resendCode} disabled={busy} onPress={() => sendCode(purpose)} />
            </View>
          </>
        )}

        {(!usesCode || codeSent) && (
          <>
            <Field
              label={page === 'link' ? t.linkPassword : page === 'reset' ? t.newPassword : t.password}
              placeholder={usesCode ? t.newPasswordPlaceholder : t.passwordPlaceholder}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={usesCode ? 'new-password' : 'current-password'}
              returnKeyType="done"
              onSubmitEditing={submit}
            />
            {usesCode && <ShowPasswordHint />}
            <PrimaryButton label={submitLabel} disabled={busy} onPress={submit} />
          </>
        )}

        {page === 'login' && (
          <View style={loginStyles.links}>
            <TextButton label={t.forgotPassword} disabled={busy} onPress={() => go('reset')} />
          </View>
        )}
      </View>
      <Status error={error} busy={busy} notice={notice} />
      <View style={loginStyles.footer} />
    </LoginFrame>
  );
}
