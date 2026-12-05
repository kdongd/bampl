import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { VenueDetail } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { businessWeekday, closedDateText, weekHours, WEEKDAYS } from '@/format/venue';
import { useText } from '@/i18n';
import { colors } from '@/theme';

/**
 * 주소 바로 아래 영업시간 한 줄: [영업 중] 오늘 18:00 ~ 다음날 02:00 ⌄
 * 누르면 월~일 영업시간과 2주 안 휴무일이 펼쳐진다. 오늘(자정 넘어 이어지는 영업은 전날)은 굵게.
 */
export function TodayHours({ venue }: { venue: Pick<VenueDetail, 'hours' | 'openStatus' | 'closedDates'> }) {
  const t = useText().venue;
  const [open, setOpen] = useState(false);

  if (venue.hours.length === 0) {
    return (
      <View style={styles.row}>
        <Feather name="clock" size={15} color={colors.muted} />
        <Text style={styles.muted}>{t.hours.none}</Text>
      </View>
    );
  }

  const today = businessWeekday(venue.hours);
  const week = weekHours(t.format, venue.hours);
  const todayRow = week.find((row) => row.day === today)!;
  const state = venue.openStatus?.status;
  // 휴무일은 칩("오늘 휴무")만으로 충분하다
  const todayText =
    state === 'DAY_OFF' ? null : todayRow.ranges.length === 0 ? t.hours.offToday : t.hours.today(todayRow.ranges.join(', '));

  return (
    <View>
      <Touchable
        label={open ? t.hours.collapse : t.hours.expand}
        onPress={() => setOpen((value) => !value)}
        style={styles.row}>
        <Feather name="clock" size={15} color={colors.muted} />
        {state && (
          <View style={[styles.chip, state === 'OPEN' && styles.chipOpen]}>
            <Text style={[styles.chipText, state === 'OPEN' && styles.chipTextOpen]}>{t.format.state[state]}</Text>
          </View>
        )}
        {todayText && (
          <Text numberOfLines={1} style={styles.today}>
            {todayText}
          </Text>
        )}
        <View style={styles.spacer} />
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
      </Touchable>

      {open && (
        <View style={styles.week}>
          {week.map((row) => {
            const isToday = row.day === today;
            return (
              <View key={row.day} style={styles.day}>
                <Text style={[styles.dayName, isToday && styles.bold]}>{t.format.dayShort[WEEKDAYS.indexOf(row.day)]}</Text>
                <View style={styles.dayBody}>
                  <Text style={[styles.dayText, isToday && styles.bold]}>
                    {row.ranges.length ? row.ranges.join(', ') : t.hours.dayOff}
                  </Text>
                  {row.notes.map((note) => (
                    <Text key={note} style={styles.note}>
                      {note}
                    </Text>
                  ))}
                </View>
              </View>
            );
          })}
          {venue.closedDates.length > 0 && (
            <Text style={styles.closed}>
              {t.hours.tempClosed} · {venue.closedDates.map((date) => closedDateText(t.format, date)).join(', ')}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 },
  muted: { fontSize: 14, color: colors.muted },
  chip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: colors.panel },
  chipOpen: { backgroundColor: colors.ink },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  chipTextOpen: { color: colors.onAccent },
  spacer: { flex: 1 },
  today: { flexShrink: 1, fontSize: 14, color: colors.ink },
  week: { marginTop: 4, marginLeft: 21, paddingVertical: 6, gap: 6 },
  day: { flexDirection: 'row', gap: 14 },
  dayName: { width: 18, fontSize: 14, color: colors.muted },
  dayBody: { flex: 1 },
  dayText: { fontSize: 14, color: colors.ink },
  note: { marginTop: 1, fontSize: 12, color: colors.muted },
  bold: { fontWeight: '700', color: colors.ink },
  closed: { marginTop: 4, fontSize: 13, color: colors.muted },
});
