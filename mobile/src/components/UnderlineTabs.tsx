import { StyleSheet, Text, View } from 'react-native';

import { colors, screenPadding, typography } from '@/theme';

import { Touchable } from './Touchable';

type Tab<K extends string> = { key: K; title: string };

type Props<K extends string> = {
  tabs: readonly Tab<K>[];
  value: K;
  onChange: (key: K) => void;
};

/** 홈 위 탭과 같은 모양: 고른 탭은 검은 글자 + 글자 폭 밑줄, 나머지는 회색 */
export function UnderlineTabs<K extends string>({ tabs, value, onChange }: Props<K>) {
  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <Touchable
            key={tab.key}
            label={tab.title}
            role="tab"
            selected={selected}
            onPress={() => onChange(tab.key)}
            style={styles.tab}>
            <View style={styles.label}>
              <Text style={[typography.tabLabel, { color: selected ? colors.ink : colors.muted }]}>{tab.title}</Text>
              <View style={[styles.indicator, !selected && styles.indicatorHidden]} />
            </View>
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: screenPadding,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  tab: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'flex-end' },
  label: { alignItems: 'stretch' },
  indicator: { height: 2, marginTop: 10, backgroundColor: colors.ink },
  indicatorHidden: { backgroundColor: 'transparent' },
});
