import { View, Text, Pressable, ScrollView, StyleSheet, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ChevronRight } from '@shared/ui';
import { ScreenHeader } from '@widgets/ScreenHeader';
import { useUserStore } from '@entities/user';
import { useDaysActive } from '@entities/transaction';
import { useWakeWordStore, ensureMicPermission } from '@features/voice-wakeword';

function ProfileRow({ icon, title, last }: { icon: string; title: string; last?: boolean }) {
  return (
    <Pressable
      style={[
        styles.row,
        !last && { borderBottomWidth: 1, borderBottomColor: FC.borderSoft },
      ]}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={styles.rowTitle}>{title}</Text>
      <ChevronRight />
    </Pressable>
  );
}

export function PerfilPage() {
  const user = useUserStore((s) => s.user);
  const daysActive = useDaysActive();
  const wakeEnabled = useWakeWordStore((s) => s.enabled);
  const setWakeEnabled = useWakeWordStore((s) => s.setEnabled);
  const initials = user.name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2);

  // Ask for the microphone permission the moment the user opts in. If it's
  // denied we leave the switch off so it never shows "on" while deaf.
  async function handleWakeToggle(value: boolean) {
    if (!value) {
      setWakeEnabled(false);
      return;
    }
    const granted = await ensureMicPermission();
    if (granted) {
      setWakeEnabled(true);
    } else {
      setWakeEnabled(false);
      Alert.alert(
        'Permiso de micrófono',
        'Para que FinCoach te escuche necesitas permitir el micrófono. Actívalo en los ajustes del teléfono e inténtalo de nuevo.',
      );
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <ScreenHeader title="Perfil" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userBusiness}>{user.business}</Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          {[
            { icon: '📦', label: 'Categoría', value: user.category },
            { icon: '📍', label: 'Ciudad', value: user.city },
            { icon: '💼', label: 'Capital inicial', value: `S/ ${user.capital}` },
          ].map((r, i, arr) => (
            <View
              key={i}
              style={[
                styles.detailRow,
                i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: FC.borderSoft },
              ]}
            >
              <Text style={styles.detailIcon}>{r.icon}</Text>
              <Text style={styles.detailLabel}>{r.label}</Text>
              <Text style={styles.detailValue}>{r.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statEyebrow}>MIEMBRO DESDE</Text>
            <Text style={styles.statValue}>Mayo 2026</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEyebrow}>DÍAS REGISTRANDO</Text>
            <Text style={[styles.statValue, { color: FC.green, fontSize: 22 }]}>{daysActive}</Text>
          </View>
        </View>

        <View style={styles.voiceCard}>
          <Text style={styles.voiceIcon}>🎙️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.voiceTitle}>Escuchar "FinCoach"</Text>
            <Text style={styles.voiceSub}>
              Registra ventas por voz aunque la app esté minimizada
            </Text>
          </View>
          <Switch
            value={wakeEnabled}
            onValueChange={handleWakeToggle}
            trackColor={{ false: FC.border, true: FC.green }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.menuCard}>
          <ProfileRow icon="⚙️" title="Ajustes de notificaciones" />
          <ProfileRow icon="📲" title="Cómo usar el app" />
          <ProfileRow icon="🔒" title="Privacidad de mis datos" />
          <ProfileRow icon="❓" title="Ayuda" last />
        </View>

        <Pressable style={styles.logout}>
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </Pressable>

        <Text style={styles.versionText}>FinCoach · v1.0 · {user.city}, Perú</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  content: { paddingHorizontal: 18, paddingBottom: 24, gap: 14 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: FC.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  userName: {
    fontSize: 17,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.4,
  },
  userBusiness: {
    fontSize: 13,
    color: FC.inkSoft,
    fontWeight: '500',
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailIcon: { fontSize: 18, width: 28, textAlign: 'center' },
  detailLabel: {
    flex: 1,
    fontSize: 13,
    color: FC.inkSoft,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: FC.ink,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  statEyebrow: {
    fontSize: 11,
    color: FC.inkMuted,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: FC.ink,
    marginTop: 4,
    letterSpacing: -0.3,
  },
  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  voiceIcon: { fontSize: 22, width: 28, textAlign: 'center' },
  voiceTitle: {
    fontSize: 14.5,
    color: FC.ink,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  voiceSub: {
    fontSize: 12,
    color: FC.inkSoft,
    fontWeight: '500',
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowIcon: { fontSize: 20, width: 28, textAlign: 'center' },
  rowTitle: {
    flex: 1,
    fontSize: 14.5,
    color: FC.ink,
    fontWeight: '500',
  },
  logout: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '600',
    color: FC.red,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: FC.inkMuted,
    fontWeight: '500',
    letterSpacing: 0.3,
    marginTop: 4,
  },
});
