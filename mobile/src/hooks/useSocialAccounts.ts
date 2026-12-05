import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { connectSocial, disconnectSocial, type Me } from '@/api/auth';
import { ApiError } from '@/api/client';
import { runSocialLogin, takeWebReturn, type SocialResult } from '@/auth/social';
import type { SocialProvider } from '@/auth/types';
import { confirm } from '@/components/confirm';
import { text } from '@/i18n';
import { ME_KEY } from '@/state/Auth';

type Provider = Me['providers'][number];

const toPath = (provider: Provider) => provider.toLowerCase() as SocialProvider;

/** 프로필 관리 > 연결된 계정: 소셜 계정 연결 · 해제. 끝나면 내 정보를 바로 바꾼다 */
export function useSocialAccounts(me: Me | null | undefined) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState('');

  const run = async (provider: Provider, task: () => Promise<Me | null>) => {
    setBusy(provider);
    setError('');
    try {
      const next = await task();
      if (next) queryClient.setQueryData(ME_KEY, next);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : text().common.unknownError);
    } finally {
      setBusy(null);
    }
  };

  /** 소셜 로그인 결과(일회용 코드)로 지금 계정에 붙인다. 취소면 아무것도 하지 않는다 */
  const finish = async (result: SocialResult): Promise<Me | null> => {
    if ('ticket' in result) return connectSocial(result.ticket);
    if (result.error === 'failed') setError(text().account.profile.linkFailed);
    return null;
  };

  // 웹: 제공자 화면에서 돌아왔으면 이어서 연결을 마친다 (화면이 처음 열릴 때 한 번)
  useEffect(() => {
    const returned = takeWebReturn('link');
    if (!returned) return;
    Promise.resolve(returned.result)
      .then(finish)
      .then((next) => next && queryClient.setQueryData(ME_KEY, next))
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : text().common.unknownError));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = (provider: Provider) =>
    run(provider, async () => finish(await runSocialLogin(toPath(provider), undefined, 'link')));

  const disconnect = async (provider: Provider) => {
    if (!me) return;
    const t = text().account;
    const name = t.providers[provider];
    if (!me.hasPassword && me.providers.length === 1) {
      setError(t.profile.onlyLogin(name));
      return;
    }
    const ok = await confirm(t.profile.unlinkTitle(name), t.profile.unlinkMessage(name), t.profile.unlink);
    if (ok) await run(provider, () => disconnectSocial(toPath(provider)));
  };

  return { busy, error, connect, disconnect };
}
