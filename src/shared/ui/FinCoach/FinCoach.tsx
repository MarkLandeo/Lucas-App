import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { FC } from '../../config/tokens';

type Props = { size?: number; color?: string };

export function FinCoach({ size = 64, color = FC.green }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Rect x="2" y="2" width="60" height="60" rx="18" fill={color} />
      <Path
        d="M20 42V22h16"
        stroke="#fff"
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M20 32h12" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" />
      <Circle cx="44" cy="42" r="6" stroke={FC.orange} strokeWidth={3.6} fill="none" />
    </Svg>
  );
}
