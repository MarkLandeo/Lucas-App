import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import type { User } from '@entities/user';

type Props = { user: User };

export function HomeHeader({ user }: Props) {
  const firstName = user.name.split(' ')[0];
  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.greeting}>Hola, {firstName} 👋</Text>
        <Text style={styles.business}>{user.business}</Text>
      </View>
      <View style={styles.datePill}>
        <View style={styles.dot} />
        <Text style={styles.dateText}>Vie 2 May</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.6,
  },
  business: {
    fontSize: 13,
    color: FC.inkSoft,
    fontWeight: '500',
    marginTop: 2,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: FC.border,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: FC.greenScore,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: FC.inkSoft,
  },
});
