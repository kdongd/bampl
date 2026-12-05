import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getEventDates, type EventCategory } from '@/api/events';
import { BottomSheet } from '@/components/BottomSheet';
import { Touchable } from '@/components/Touchable';
import { addMonths, monthGrid, monthOf, monthRange, monthTitle, shortDateText, type Month } from '@/format/event';
import { useText } from '@/i18n';
import { colors, touchSize } from '@/theme';

/** 앞으로 몇 달까지 넘겨 볼 수 있는지 */
const MONTHS_AHEAD = 6;

type Props = {
  open: boolean;
  today: string;
  /** 고른 날짜 (없으면 null) */
  selected: string | null;
  /** 점은 지금 고른 종류 · 동네에 맞는 행사만 찍는다 */
  category: EventCategory | null;
  neighborhoodId: number | null;
  onPick: (date: string) => void;
  onClose: () => void;
};

/** 오른쪽 위 달력 아이콘으로 여는 월간 달력. 행사가 있는 날 아래에 점 */
export function CalendarSheet({ open, today, selected, category, neighborhoodId, onPick, onClose }: Props) {
  const t = useText().event;
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState<Month>(monthOf(selected ?? today));
  const [wasOpen, setWasOpen] = useState(open);

  // 열 때마다 고른 날짜(없으면 이번 달)로 돌아간다
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setMonth(monthOf(selected ?? today));
  }

  const range = monthRange(month, today);
  const dates = useQuery({
    queryKey: ['events', 'dates', range, category, neighborhoodId],
    queryFn: () => getEventDates({ ...range, category, neighborhoodId }),
    enabled: open && range !== null,
  });

  const canPrev = month > thisMonth;
  const canNext = month < addMonths(thisMonth, MONTHS_AHEAD);

  return (
    <BottomSheet open={open} title={t.calendar.title} onClose={onClose}>
      <View style={styles.nav}>
        <Touchable label={t.calendar.prev} disabled={!canPrev} onPress={() => setMonth(addMonths(month, -1))} style={styles.arrow}>
          <Feather name="chevron-left" size={22} color={canPrev ? colors.ink : colors.placeholder} />
        </Touchable>
        <Text accessibilityRole="header" style={styles.month}>
          {monthTitle(month, t)}
        </Text>
        <Touchable label={t.calendar.next} disabled={!canNext} onPress={() => setMonth(addMonths(month, 1))} style={styles.arrow}>
          <Feather name="chevron-right" size={22} color={canNext ? colors.ink : colors.placeholder} />
        </Touchable>
      </View>

      <View style={styles.week}>
        {t.weekdays.map((day) => (
          <Text key={day} style={styles.weekday}>
            {day}
          </Text>
        ))}
      </View>
      {monthGrid(month).map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((date, col) => {
            if (!date) return <View key={col} style={styles.cell} />;
            const past = date < today;
            const isSelected = date === selected;
            const isToday = date === today;
            const hasEvents = dates.data?.has(date) ?? false;
            return (
              <Touchable
                key={date}
                label={`${shortDateText(date, t)}${isToday ? t.calendar.today : ''}${hasEvents ? t.calendar.hasEvents : ''}`}
                selected={isSelected}
                disabled={past}
                onPress={() => onPick(date)}
                style={styles.cell}>
                <View style={[styles.day, isToday && styles.today, isSelected && styles.selected]}>
                  <Text
                    style={[
                      styles.dayText,
                      past && styles.pastText,
                      isToday && styles.todayText,
                      isSelected && styles.selectedText,
                    ]}>
                    {Number(date.slice(8, 10))}
                  </Text>
                </View>
                <View style={[styles.dot, hasEvents && !past && styles.dotOn]} />
              </Touchable>
            );
          })}
        </View>
      ))}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  arrow: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
  month: { fontSize: 16, fontWeight: '700', color: colors.ink },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: 6, fontSize: 12, color: colors.muted },
  cell: { flex: 1, height: 50, alignItems: 'center', justifyContent: 'center', gap: 3 },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1, borderColor: colors.ink },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayText: { fontSize: 15, color: colors.ink },
  pastText: { color: colors.placeholder },
  todayText: { fontWeight: '700' },
  selectedText: { color: colors.onAccent, fontWeight: '700' },
  dot: { width: 4, height: 4, borderRadius: 2 },
  dotOn: { backgroundColor: colors.ink },
});
