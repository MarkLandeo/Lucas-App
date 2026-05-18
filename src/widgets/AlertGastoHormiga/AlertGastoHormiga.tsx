import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import type { User } from '@entities/user';

type Props = {
  user: User;
  onDismiss: () => void;
  onSeeBoxes: () => void;
};

export function AlertGastoHormiga({ user, onDismiss, onSeeBoxes }: Props) {
  const firstName = user.name.split(' ')[0];
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Text style={styles.iconText}>⚠️</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>FINCOACH</Text>
          <Text style={styles.title}>Cuidado con tus retiros</Text>
        </View>
      </View>
      <Text style={styles.body}>
        Ojo, <Text style={styles.bold}>{firstName}</Text>. Esta semana retiraste{' '}
        <Text style={[styles.bold, { color: FC.red }]}>S/ 180</Text> para la casa. Tu negocio
        necesita al menos <Text style={styles.bold}>S/ 200</Text> para abrir el lunes.
      </Text>
      <View style={styles.actions}>
        <Pressable onPress={onDismiss} style={[styles.btn, styles.btnGhost]}>
          <Text style={styles.btnGhostText}>Entendido</Text>
        </Pressable>
        <Pressable onPress={onSeeBoxes} style={[styles.btn, styles.btnPrimary]}>
          <Text style={styles.btnPrimaryText}>Ver mis cajas</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 70,
    zIndex: 80,
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 18 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: FC.inkSoft,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 13.5,
    color: FC.ink,
    lineHeight: 20,
    fontWeight: '500',
  },
  bold: {
    fontWeight: '700',
    color: FC.ink,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  btn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhost: { backgroundColor: FC.borderSoft },
  btnPrimary: { backgroundColor: FC.green },
  btnGhostText: { fontSize: 13, fontWeight: '600', color: FC.ink },
  btnPrimaryText: { fontSize: 13, fontWeight: '600', color: '#fff' },
});
