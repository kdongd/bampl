import { StyleSheet, Text, View } from 'react-native';

import { dateTile } from '@/format/event';
import { useText } from '@/i18n';
import { colors } from '@/theme';

/** 요일 + 날짜 숫자 작은 칸 (예전 앱 "이번 주 행사"와 같은 모양) */
export function DateTile({ startsAt }: { startsAt: string }) {
  const t = useText().event;
  const { weekday, day } = dateTile(startsAt, t);
  return (
    <View style={styles.tile}>
      <Text style={styles.weekday}>{weekday}</Text>
      <Text style={styles.day}>{day}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.panel,
  },
  weekday: { fontSize: 11, color: colors.muted },
  day: { fontSize: 18, fontWeight: '600', color: colors.ink },
});
