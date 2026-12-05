import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

/** 동그란 프로필 사진. 올린 사진이 없으면 사람 아이콘 */
export function Avatar({ uri, size }: { uri: string | null; size: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.circle, shape]}>
      {uri ? (
        <Image source={uri} contentFit="cover" transition={150} style={shape} accessibilityIgnoresInvertColors />
      ) : (
        <Feather name="user" size={Math.round(size * 0.46)} color={colors.ink} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.panel },
});
