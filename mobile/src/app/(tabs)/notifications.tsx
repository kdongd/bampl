import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { BackHeader } from '@/components/Headers';
import { colors, typography } from '@/theme';

export default function NotificationsScreen() {
  return (
    <View style={styles.screen}>
      <BackHeader title="알림" />
      <View style={styles.empty}>
        <Feather name="bell" size={29} color={colors.muted} />
        <Text style={typography.small}>아직 받은 알림이 없어요.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  empty: { alignItems: 'center', padding: 40, gap: 12 },
});
