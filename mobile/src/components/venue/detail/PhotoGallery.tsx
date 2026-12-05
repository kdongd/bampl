import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { useText } from '@/i18n';

/** 점은 이만큼까지만 보여 준다 (넘으면 "1 / 12" 글자만) */
const MAX_DOTS = 8;

type Props = {
  urls: string[];
  width: number;
  height: number;
  /** 사진을 누르면 크게 보기 */
  onOpen: (index: number) => void;
  /** 사진 위에 떠 있는 버튼 (뒤로 · 저장 · 공유) */
  overlay: ReactNode;
};

/** 화면 끝까지 꽉 찬 매장 사진. 옆으로 넘기고, 아래에 점과 "1 / 6"을 보여 준다. */
export function PhotoGallery({ urls, width, height, onOpen, overlay }: Props) {
  const t = useText().venue;
  const [page, setPage] = useState(0);

  return (
    <View style={{ width, height }}>
      {urls.length === 0 ? (
        <VenuePhoto uri={null} iconSize={34} style={{ width, height }} />
      ) : (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}>
          {urls.map((url, index) => (
            <Pressable
              key={`${index}-${url}`}
              accessibilityRole="imagebutton"
              accessibilityLabel={t.detail.openPhoto(index + 1)}
              onPress={() => onOpen(index)}>
              <VenuePhoto uri={url} iconSize={34} style={{ width, height }} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View pointerEvents="box-none" style={styles.overlay}>
        {overlay}
      </View>

      {urls.length > 1 && (
        <>
          {urls.length <= MAX_DOTS && (
            <View pointerEvents="none" style={styles.dots}>
              {urls.map((url, index) => (
                <View key={`${index}-${url}`} style={[styles.dot, index === page && styles.dotActive]} />
              ))}
            </View>
          )}
          <View pointerEvents="none" style={styles.counter}>
            <Text style={styles.counterText}>
              {page + 1} / {urls.length}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, top: 0 },
  dots: { position: 'absolute', left: 0, right: 0, bottom: 14, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, 0.5)' },
  dotActive: { backgroundColor: '#FFFFFF' },
  counter: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  counterText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
});
