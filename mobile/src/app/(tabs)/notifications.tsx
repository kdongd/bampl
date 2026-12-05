import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { BackHeader } from '@/components/Headers';
import { useText } from '@/i18n';
import { colors, typography } from '@/theme';

export default function NotificationsScreen() {
  const t = useText().home;
  return (
    <View style={styles.screen}>
      <BackHeader title={t.notifications} />
      <View style={styles.empty}>
        <Feather name="bell" size={29} color={colors.muted} />
        <Text style={typography.small}>{t.notificationsEmpty}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  empty: { alignItems: 'center', padding: 40, gap: 12 },
});
