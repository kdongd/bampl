import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  /** 화면 읽기 프로그램이 읽는 이름 */
  label: string;
  onPress?: () => void;
  selected?: boolean;
  disabled?: boolean;
  role?: 'button' | 'tab' | 'link';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** 앱의 모든 누르는 영역. 누르는 동안 살짝 흐려지는 모양을 한 곳에서 맞춘다. */
export function Touchable({ label, onPress, selected, disabled = false, role = 'button', style, children }: Props) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.72 }]}>
      {children}
    </Pressable>
  );
}
