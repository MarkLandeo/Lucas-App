export const FC = {
  green: '#1B4332',
  greenSoft: '#2D6A4F',
  greenTint: '#D8F3DC',
  yellow: '#FEF9C3',
  yellowDeep: '#CA8A04',
  orange: '#F97316',
  orangeDeep: '#EA580C',
  red: '#DC2626',
  greenScore: '#16A34A',

  bg: '#F9FAFB',
  surface: '#FFFFFF',
  ink: '#0F1419',
  inkSoft: '#52525B',
  inkMuted: '#A1A1AA',
  border: '#E4E4E7',
  borderSoft: '#F1F1F4',
} as const;

export const Typography = {
  display: 'System',
  sans: 'System',
} as const;

export type FCColor = keyof typeof FC;
