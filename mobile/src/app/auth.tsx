import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { keepWebReturn } from '@/auth/social';

/**
 * 소셜 로그인을 마치고 돌아오는 주소 (…/auth#ticket=…).
 * 웹: 결과를 챙겨 시작한 화면(로그인 창 · 프로필 관리)으로 넘긴다. 주소에 일회용 코드가 남지 않게 바로 바꾼다.
 * 앱: 보통은 앱 안 브라우저가 이 주소를 가로채므로 여기까지 오지 않는다. 오면 홈으로.
 */
export default function AuthReturn() {
  const [purpose] = useState(() => (Platform.OS === 'web' ? keepWebReturn(globalThis.location.href) : null));
  return <Redirect href={purpose === 'link' ? '/profile' : purpose === 'login' ? '/login' : '/'} />;
}
