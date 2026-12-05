import { setLanguage } from '@/i18n';

// 기기 저장소 대신 메모리에 둔다
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// 테스트는 컴퓨터 언어와 상관없이 한국어 화면으로 본다
setLanguage('ko');
