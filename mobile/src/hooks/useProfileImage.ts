import { useQueryClient } from '@tanstack/react-query';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

import { removeProfileImage, uploadProfileImage, type Me } from '@/api/auth';
import { ApiError } from '@/api/client';
import { text } from '@/i18n';
import { ME_KEY } from '@/state/Auth';

/** 올리기 전에 줄이는 크기: 화면에서 가장 크게 보여도 100pt 남짓이라 512px면 충분하다 */
const UPLOAD_SIZE = 512;

/** 프로필 사진 고르기 · 올리기 · 지우기. 끝나면 내 정보를 바로 바꿔 모든 화면에 반영한다 */
export function useProfileImage() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (task: () => Promise<Me>) => {
    setBusy(true);
    setError('');
    try {
      queryClient.setQueryData(ME_KEY, await task());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : text().account.profile.photoFailed);
    } finally {
      setBusy(false);
    }
  };

  /** 앨범에서 고르고 정사각형으로 자른 뒤, 줄여서 JPEG로 올린다 */
  const pickFromLibrary = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    await run(async () => {
      const resized = await ImageManipulator.manipulate(asset.uri).resize({ width: UPLOAD_SIZE }).renderAsync();
      const file = await resized.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
      return uploadProfileImage(file.uri);
    });
  };

  const resetToDefault = () => run(removeProfileImage);

  return { busy, error, pickFromLibrary, resetToDefault };
}
