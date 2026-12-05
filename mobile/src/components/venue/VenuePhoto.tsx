import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

type Props = { uri: string | null; style?: StyleProp<ViewStyle>; iconSize?: number };

/** 매장 사진. 사진이 없으면 회색 칸에 그림 아이콘. */
export function VenuePhoto({ uri, style, iconSize = 24 }: Props) {
  return (
    <View style={[styles.box, style]}>
      {uri ? (
        <Image source={{ uri }} contentFit="cover" transition={150} style={StyleSheet.absoluteFill} />
      ) : (
        <Feather name="image" size={iconSize} color={colors.muted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.panel },
});
