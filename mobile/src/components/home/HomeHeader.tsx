import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { SearchButton } from '@/components/SearchButton';
import { Touchable } from '@/components/Touchable';
import { setLanguage, useLanguage, useText } from '@/i18n';
import { colors, headerGradient, screenPadding, touchSize } from '@/theme';

type Props = {
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
};

/** 홈 맨 위: 왼쪽 검색칸(누르면 검색 화면), 오른쪽 언어 · 알림 · 메뉴 묶음 (로고 없음) */
export function HomeHeader({ onOpenMenu, onOpenNotifications }: Props) {
  const t = useText().home;
  const language = useLanguage();
  return (
    <View style={styles.header}>
      <SearchButton style={styles.search} />

      <View style={styles.actions}>
        <LinearGradient pointerEvents="none" colors={headerGradient} style={StyleSheet.absoluteFill} />
        {/* 지금 언어가 진하게, 누르면 다른 언어로 */}
        <Touchable
          label={t.language}
          onPress={() => setLanguage(language === 'ko' ? 'en' : 'ko')}
          style={[styles.action, styles.languageAction]}>
          <Text style={styles.language}>
            <Text style={language === 'ko' ? styles.languageOn : undefined}>KR</Text>
            {' / '}
            <Text style={language === 'en' ? styles.languageOn : undefined}>EN</Text>
          </Text>
        </Touchable>
        <Touchable label={t.notifications} onPress={onOpenNotifications} style={styles.action}>
          <SimpleLineIcons name="bell" size={22} color={colors.icon} />
        </Touchable>
        <Touchable label={t.menu} onPress={onOpenMenu} style={styles.action}>
          <SimpleLineIcons name="menu" size={19} color={colors.icon} />
        </Touchable>
      </View>
    </View>
  );
}

const pill = {
  height: touchSize,
  borderRadius: touchSize / 2,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.outline,
  overflow: 'hidden',
  flexDirection: 'row',
} as const;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: screenPadding,
    paddingVertical: 2,
  },
  search: { flex: 1, minWidth: 0 },
  actions: { ...pill, width: '41.3%', minWidth: 132 },
  action: { flex: 1, minHeight: touchSize, alignItems: 'center', justifyContent: 'center' },
  // 글자가 아이콘보다 넓어서 칸을 조금 넓히고, 묶음 왼쪽 끝에 붙어 보이지 않게 띄운다
  languageAction: { flex: 1.4, paddingLeft: 8 },
  language: { fontSize: 11, fontWeight: '500', letterSpacing: 0.2, color: colors.muted },
  languageOn: { fontWeight: '800', color: colors.icon },
});
