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
import { useAuth } from '@/state/Auth';

type Page = 'choose' | 'login' | 'signup' | 'reset' | 'link';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

/** 서버 에러를 화면에 보일 한 줄로 */
function messageOf(error: unknown): string {
  if (error instanceof ApiError) return error.errors[0]?.reason && error.code === 'INVALID_INPUT' ? error.errors[0].reason : error.message;
  return '잠시 후 다시 시도해 주세요.';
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
      setError(result.error === 'cancelled' ? '로그인을 취소했어요.' : '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.');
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
    if (!EMAIL_PATTERN.test(address)) throw new ApiError(400, 'CLIENT', '이메일 주소를 확인해 주세요.');
    return address;
  };
  const checkPassword = () => {
    if (!PASSWORD_PATTERN.test(password)) throw new ApiError(400, 'CLIENT', '비밀번호는 8자 이상, 영문과 숫자를 모두 넣어 주세요.');
  };

  const sendCode = (purpose: 'SIGNUP' | 'PASSWORD_RESET') =>
    run(async () => {
      await sendEmailCode(checkEmail(), purpose);
      setCodeSent(true);
      setNotice('메일로 6자리 코드를 보냈어요. 10분 안에 입력해 주세요.');
    });

  const submit = () =>
    run(async () => {
      if (page === 'link' && link) {
        try {
          await finish(await linkSocial(link.ticket, password), link.provider);
        } catch (e) {
          if (e instanceof ApiError && e.code === 'LOGIN_FAILED') throw new ApiError(401, 'CLIENT', '비밀번호를 다시 확인해 주세요.');
          if (e instanceof ApiError && e.code === 'UNAUTHORIZED') {
            go('choose');
            throw new ApiError(401, 'CLIENT', '확인 기회가 끝났어요. 소셜 로그인을 다시 시작해 주세요.');
          }
          throw e;
        }
        return;
      }
      const address = checkEmail();
      if (page === 'login') {
        if (!password) throw new ApiError(400, 'CLIENT', '비밀번호를 입력해 주세요.');
        await finish(await login(address, password), 'email');
        return;
      }
      if (!/^\d{6}$/.test(code)) throw new ApiError(400, 'CLIENT', '메일로 받은 6자리 숫자를 입력해 주세요.');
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
          <Text accessibilityRole="header" accessibilityLabel="밤플" style={loginStyles.logo}>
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
          <TextButton label="이메일 가입" disabled={busy} onPress={() => go('signup')} />
          <LinkDivider />
          <TextButton label="이메일 로그인" disabled={busy} onPress={() => go('login')} />
        </View>
        {recent === 'email' && <Text style={loginStyles.hint}>최근 이메일로 로그인했어요</Text>}
        <Status error={error} busy={busy} />
        <View style={loginStyles.footer} />
      </LoginFrame>
    );
  }

  const usesCode = page === 'signup' || page === 'reset';
  const purpose = page === 'signup' ? 'SIGNUP' : 'PASSWORD_RESET';
  const titles: Record<Exclude<Page, 'choose'>, string> = {
    login: '이메일 로그인',
    signup: '이메일 가입',
    reset: '비밀번호 찾기',
    link: '기존 계정 연결',
  };
  const submitLabel = { login: '로그인', signup: '가입하기', reset: '비밀번호 바꾸고 로그인', link: '연결하고 로그인' }[page];

  return (
    <LoginFrame onBack={() => go('choose')} onClose={close} busy={busy}>
      <View style={loginStyles.form}>
        <FormTitle
          title={titles[page]}
          copy={
            page === 'link'
              ? `${link?.email}로 가입한 밤플 계정이 있어요. 기존 비밀번호를 입력하면 바로 연결돼요.`
              : page === 'reset'
                ? '가입한 이메일로 확인 코드를 보내 드려요.'
                : undefined
          }
        />
        {page !== 'link' && (
          <Field
            label="이메일"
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
          <PrimaryButton label="확인 코드 받기" disabled={busy} onPress={() => sendCode(purpose)} />
        )}

        {usesCode && codeSent && (
          <>
            <Field
              label="확인 코드"
              placeholder="6자리 숫자"
              value={code}
              onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
            />
            <View style={loginStyles.row}>
              <TextButton label="코드 다시 받기" disabled={busy} onPress={() => sendCode(purpose)} />
            </View>
          </>
        )}

        {(!usesCode || codeSent) && (
          <>
            <Field
              label={page === 'link' ? '기존 밤플 비밀번호' : page === 'reset' ? '새 비밀번호' : '비밀번호'}
              placeholder={usesCode ? '8자 이상, 영문 + 숫자' : '비밀번호 입력'}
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
            <TextButton label="비밀번호 찾기" disabled={busy} onPress={() => go('reset')} />
          </View>
        )}
      </View>
      <Status error={error} busy={busy} notice={notice} />
      <View style={loginStyles.footer} />
    </LoginFrame>
  );
}
