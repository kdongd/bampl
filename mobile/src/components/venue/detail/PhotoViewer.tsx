import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { useRef, useState, type ComponentRef } from 'react';
import { Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Touchable } from '@/components/Touchable';
import { useText } from '@/i18n';

type Props = {
  urls: string[];
  /** 처음 보여 줄 사진. null이면 닫힌 상태 */
  start: number | null;
  onClose: () => void;
};

/** 사진 크게 보기: 검은 바탕에 사진 전체, 옆으로 넘긴다. */
export function PhotoViewer({ urls, start, onClose }: Props) {
  return (
    <Modal visible={start !== null} animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait']}>
      {start !== null && <Pages urls={urls} start={start} onClose={onClose} />}
    </Modal>
  );
}

function Pages({ urls, start, onClose }: { urls: string[]; start: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const t = useText().venue;
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(start);
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        // 누른 사진부터 보여 준다
        onLayout={() => pager.current?.scrollTo({ x: start * width, animated: false })}
        onScroll={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}>
        {urls.map((url, index) => (
          <Image
            key={`${index}-${url}`}
            source={{ uri: url }}
            contentFit="contain"
            accessibilityLabel={t.detail.photo(index + 1)}
            style={{ width, height }}
          />
        ))}
      </ScrollView>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Touchable label={t.detail.close} onPress={onClose} style={styles.close}>
          <Feather name="x" size={24} color="#FFFFFF" />
        </Touchable>
        <Text style={styles.counter}>
          {page + 1} / {urls.length}
        </Text>
        <View style={styles.close} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  counter: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
});
