import { View, ViewStyle, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';
import { ReactNode, useState } from 'react';

type Props = {
  colors: string[];
  style?: ViewStyle | ViewStyle[];
  children?: ReactNode;
  start?: { x: number; y: number };
  end?: { x: number; y: number };
};

export function LinearGradient({ colors, style, children, start = { x: 0, y: 0 }, end = { x: 1, y: 1 } }: Props) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View
      style={style}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 && (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Defs>
            <SvgLinearGradient id="grad" x1={start.x} y1={start.y} x2={end.x} y2={end.y}>
              {colors.map((c, i) => (
                <Stop key={i} offset={i / (colors.length - 1)} stopColor={c} stopOpacity="1" />
              ))}
            </SvgLinearGradient>
          </Defs>
          <Rect x="0" y="0" width={size.w} height={size.h} fill="url(#grad)" />
        </Svg>
      )}
      {children}
    </View>
  );
}
