import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';

import { fetchMe, logout, withdraw, type LoginResponse, type Me } from '@/api/auth';
import { getTokens, isRestored, restoreSession, setTokens, subscribe } from '@/auth/session';
import { saveLastMethod } from '@/auth/storage';
import type { LoginMethod } from '@/auth/types';

type AuthState = {
  /** 저장된 로그인을 다 불러왔는지 (앱을 켠 직후에는 false) */
  ready: boolean;
  signedIn: boolean;
  me: Me | undefined;
  /** 로그인 성공 — 토큰을 저장하고 마지막 로그인 수단을 기억한다 */
  signIn: (response: LoginResponse, method: LoginMethod) => Promise<void>;
  signOut: () => Promise<void>;
  withdraw: () => Promise<void>;
  /** 로그인 창을 띄운다. 로그인하면 next로 이동하고, 닫으면 그대로 */
  openLogin: (next?: Href) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export const ME_KEY = ['me'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const tokens = useSyncExternalStore(subscribe, getTokens, getTokens);
  const ready = useSyncExternalStore(subscribe, isRestored, isRestored);
  const signedIn = tokens !== null;

  useEffect(() => {
    void restoreSession();
  }, []);

  const meQuery = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, enabled: signedIn });

  // 로그아웃되면(유지 토큰 만료 포함) 내 정보를 지운다
  useEffect(() => {
    if (!signedIn) queryClient.removeQueries({ queryKey: ME_KEY });
  }, [signedIn, queryClient]);

  const signIn = useCallback(
    async (response: LoginResponse, method: LoginMethod) => {
      queryClient.setQueryData(ME_KEY, response.user);
      await setTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
      await saveLastMethod(method).catch(() => undefined);
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    const current = getTokens();
    // 서버에서 못 지워도(연결 끊김 등) 이 기기에서는 로그아웃한다
    if (current) await logout(current.refreshToken).catch(() => undefined);
    await setTokens(null);
  }, []);

  const withdrawMe = useCallback(async () => {
    await withdraw();
    await setTokens(null);
  }, []);

  const openLogin = useCallback((next?: Href) => {
    router.push({ pathname: '/login', params: next ? { next: String(next) } : {} });
  }, []);

  const value = useMemo(
    () => ({ ready, signedIn, me: signedIn ? meQuery.data : undefined, signIn, signOut, withdraw: withdrawMe, openLogin }),
    [ready, signedIn, meQuery.data, signIn, signOut, withdrawMe, openLogin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider 안에서만 쓸 수 있어요.');
  return value;
}
