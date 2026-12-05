import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { setEventSaved } from '@/api/events';
import { useAuth } from '@/state/Auth';

/** 행사 저장: 로그인하지 않았으면 로그인 창을 연다. 누르면 바로 바꾸고, 실패하면 되돌린다 (매장 세이브와 같은 방식) */
export function useEventSave(event: { id: number; saved: boolean }) {
  const queryClient = useQueryClient();
  const { signedIn, openLogin } = useAuth();
  const [saved, setSaved] = useState(event.saved);
  const [syncedWith, setSyncedWith] = useState(event.saved);

  if (syncedWith !== event.saved) {
    setSyncedWith(event.saved);
    setSaved(event.saved);
  }

  const mutation = useMutation({
    mutationFn: (next: boolean) => setEventSaved(event.id, next),
    onError: (_error, next) => setSaved(!next),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });

  const toggleSave = () => {
    if (!signedIn) {
      openLogin();
      return;
    }
    const next = !saved;
    setSaved(next);
    mutation.mutate(next);
  };

  return { saved, toggleSave };
}
