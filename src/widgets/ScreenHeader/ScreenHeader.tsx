import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';

type Props = { title: string; subtitle?: string };

export function ScreenHeader({ title, subtitle }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.9,
  },
  subtitle: {
    fontSize: 13,
    color: FC.inkSoft,
    fontWeight: '500',
    marginTop: 2,
  },
});
