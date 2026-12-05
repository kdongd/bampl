import { Alert, Platform } from 'react-native';

import { text } from '@/i18n';

/** 되돌릴 수 없는 일 전에 한 번 더 묻는다. 웹은 브라우저 확인 창 (Alert 버튼이 웹에서는 동작하지 않는다) */
export function confirm(title: string, message: string, okLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? false);
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: text().common.cancel, style: 'cancel', onPress: () => resolve(false) },
      { text: okLabel, style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}
