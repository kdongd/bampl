import { StyleSheet } from 'react-native';

import { colors } from './colors';

/** 글자 모양. 화면마다 크기 · 굵기를 새로 정하지 않고 이 이름으로 쓴다. */
export const typography = StyleSheet.create({
  pageTitle: { fontSize: 26, fontWeight: '700', color: colors.ink },
  title: { fontSize: 20, fontWeight: '700', letterSpacing: -0.65, color: colors.ink },
  sectionTitle: { fontSize: 17, fontWeight: '600', letterSpacing: -0.4, color: colors.ink },
  tabLabel: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 25, color: colors.ink },
  small: { fontSize: 14, color: colors.ink },
  meta: { fontSize: 12, color: colors.muted },
  empty: { fontSize: 15, lineHeight: 23, color: colors.muted },
});
