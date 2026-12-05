import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { setVenueSaved } from '@/api/venues';
import { useAuth } from '@/state/Auth';

/** 세이브: 로그인하지 않았으면 로그인 창을 연다. 누르면 바로 바꾸고, 실패하면 되돌린다 */
export function useVenueSave(venue: { id: number; saved: boolean }) {
  const queryClient = useQueryClient();
  const { signedIn, openLogin } = useAuth();
  const [saved, setSaved] = useState(venue.saved);
  const [syncedWith, setSyncedWith] = useState(venue.saved);

  // 서버 값이 바뀌면(로그인 후 다시 받음 등) 따라간다
  if (syncedWith !== venue.saved) {
    setSyncedWith(venue.saved);
    setSaved(venue.saved);
  }

  const mutation = useMutation({
    mutationFn: (next: boolean) => setVenueSaved(venue.id, next),
    onError: (_error, next) => setSaved(!next),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['venues'] }),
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
