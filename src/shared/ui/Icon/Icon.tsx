import Svg, { Path, Rect, Circle, Line } from 'react-native-svg';
import { FC } from '../../config/tokens';

type IconProps = { size?: number; color?: string };

export const HomeIcon = ({ size = 22, color = FC.inkMuted }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 11l9-8 9 8v9a2 2 0 01-2 2h-4v-7h-6v7H5a2 2 0 01-2-2v-9z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const HistoryIcon = ({ size = 22, color = FC.inkMuted }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3.5" y="4.5" width="17" height="16" rx="2.5" stroke={color} strokeWidth={2} />
    <Path d="M8 9h8M8 13h8M8 17h5" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const ScoreIcon = ({ size = 22, color = FC.inkMuted }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3l2.6 5.5 6 .9-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.9L12 3z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </Svg>
);

export const ProfileIcon = ({ size = 22, color = FC.inkMuted }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} />
    <Path d="M4 21c1-4.4 4.6-7 8-7s7 2.6 8 7" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const ChartIcon = ({ size = 22, color = FC.inkMuted }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20V4" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M4 20h16" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Rect x="7.5" y="12" width="3" height="5" rx="1" stroke={color} strokeWidth={2} />
    <Rect x="13.5" y="8" width="3" height="9" rx="1" stroke={color} strokeWidth={2} />
  </Svg>
);

export const ChevronLeft = ({ size = 14, color = FC.ink }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
    <Path
      d="M9 2L4 7l5 5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChevronRight = ({ size = 14, color = FC.inkMuted }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
    <Path
      d="M5 2l5 5-5 5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const Close = ({ size = 12, color = FC.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 12 12" fill="none">
    <Path d="M2 2l8 8M10 2l-8 8" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const Check = ({ size = 40, color = FC.green }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
    <Path
      d="M10 21l7 7 14-16"
      stroke={color}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const MicIcon = ({ size = 28, color = '#fff' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
    <Rect x="9" y="2" width="10" height="14" rx="5" fill={color} />
    <Path
      d="M5 14c0 5 4 9 9 9s9-4 9-9"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      fill="none"
    />
    <Line x1="14" y1="23" x2="14" y2="27" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    <Line x1="10" y1="27" x2="18" y2="27" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const CameraIcon = ({ size = 22, color = FC.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="7" width="20" height="14" rx="3" stroke={color} strokeWidth={1.9} fill="none" />
    <Circle cx="12" cy="14" r="4" stroke={color} strokeWidth={1.9} fill="none" />
    <Path
      d="M8 7l1.5-2.5h5L16 7"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      fill="none"
    />
  </Svg>
);

export const ArrowUp = ({ size = 10, color = '#fff' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 10 10">
    <Path d="M5 1l4 5H6v3H4V6H1l4-5z" fill={color} />
  </Svg>
);

export const ArrowDown = ({ size = 9, color = '#A16207' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 10 10">
    <Path d="M5 9L1 4h3V1h2v3h3L5 9z" fill={color} />
  </Svg>
);

export const WarningCircle = ({ size = 14, color = FC.yellowDeep }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 14 14">
    <Path d="M7 2v6M7 11v0.5" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
  </Svg>
);

export const CheckSmall = ({ size = 14, color = FC.greenScore }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 14 14">
    <Path
      d="M3 7l3 3 5-6"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);
