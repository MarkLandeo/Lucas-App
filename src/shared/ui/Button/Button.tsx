import { useState } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  GestureResponderEvent,
} from 'react-native';
import { FC } from '../../config/tokens';

export type ButtonVariant = 'orange' | 'green' | 'ghost' | 'outline';
export type ButtonSize = 'lg' | 'md' | 'sm';

type Props = {
  children: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  onPress?: (e: GestureResponderEvent) => void;
  disabled?: boolean;
  style?: ViewStyle;
};

const VARIANT_STYLES: Record<ButtonVariant, { bg: string; fg: string; pressedBg: string; border?: string }> = {
  orange: { bg: FC.orange, fg: '#fff', pressedBg: FC.orangeDeep },
  green: { bg: FC.green, fg: '#fff', pressedBg: FC.greenSoft },
  ghost: { bg: 'transparent', fg: FC.green, pressedBg: FC.borderSoft },
  outline: { bg: '#fff', fg: FC.ink, pressedBg: FC.bg, border: FC.border },
};

const SIZE_STYLES: Record<ButtonSize, { h: number; fs: number; px: number; br: number }> = {
  lg: { h: 56, fs: 17, px: 24, br: 16 },
  md: { h: 48, fs: 15, px: 20, br: 14 },
  sm: { h: 38, fs: 13, px: 14, br: 10 },
};

export function Button({
  children,
  variant = 'orange',
  size = 'lg',
  fullWidth = true,
  onPress,
  disabled,
  style,
}: Props) {
  const [pressed, setPressed] = useState(false);
  const v = VARIANT_STYLES[variant];
  const s = SIZE_STYLES[size];

  const containerStyle: ViewStyle = {
    height: s.h,
    paddingHorizontal: s.px,
    backgroundColor: disabled ? FC.borderSoft : pressed ? v.pressedBg : v.bg,
    borderRadius: s.br,
    borderWidth: v.border ? 1.5 : 0,
    borderColor: v.border ?? 'transparent',
    width: fullWidth ? '100%' : undefined,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.5 : 1,
    ...(variant === 'orange' && !disabled
      ? { shadowColor: FC.orange, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 6 }
      : {}),
    ...(variant === 'green' && !disabled
      ? { shadowColor: FC.green, shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 4 }
      : {}),
  };

  const textStyle: TextStyle = {
    color: v.fg,
    fontSize: s.fs,
    fontWeight: '600',
    letterSpacing: -0.2,
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={disabled}
      style={[styles.base, containerStyle, style]}
    >
      <Text style={textStyle}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
