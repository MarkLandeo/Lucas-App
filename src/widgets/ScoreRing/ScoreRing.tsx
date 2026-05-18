import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { FC } from '@shared/config';

type Props = { value: number };

export function ScoreRing({ value }: Props) {
  const r = 64;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, value) / 100;
  const color = value >= 71 ? FC.greenScore : value >= 41 ? FC.yellowDeep : FC.red;

  return (
    <Svg width={170} height={170} viewBox="0 0 170 170">
      <Circle cx="85" cy="85" r={r} stroke={FC.borderSoft} strokeWidth={14} fill="none" />
      <Circle
        cx="85"
        cy="85"
        r={r}
        stroke={color}
        strokeWidth={14}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c} ${c}`}
        strokeDashoffset={c * (1 - pct)}
        transform="rotate(-90 85 85)"
      />
      <SvgText
        x="85"
        y="92"
        textAnchor="middle"
        fontSize={38}
        fontWeight="700"
        fill={FC.ink}
      >
        {value}
      </SvgText>
      <SvgText
        x="85"
        y="112"
        textAnchor="middle"
        fontSize={11}
        fontWeight="600"
        fill={FC.inkMuted}
      >
        DE 100
      </SvgText>
    </Svg>
  );
}
