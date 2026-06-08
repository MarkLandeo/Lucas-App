import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
  Modal,
  Share,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { FC } from '@shared/config';
import { ChevronRight, Close } from '@shared/ui';
import { ScreenHeader } from '@widgets/ScreenHeader';
import { getRecoveryCode, logout } from '@shared/api';
import { useUserStore } from '@entities/user';
import { useDaysActive } from '@entities/transaction';
import { useWakeWordStore, ensureMicPermission } from '@features/voice-wakeword';

function ProfileRow({
  icon,
  title,
  last,
  onPress,
}: {
  icon: string;
  title: string;
  last?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: 1, borderBottomColor: FC.borderSoft },
        pressed && { backgroundColor: FC.borderSoft },
      ]}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={styles.rowTitle}>{title}</Text>
      <ChevronRight />
    </Pressable>
  );
}

// Content for the help/info sheets so the profile menu rows actually do something
// (they were inert placeholders). Plain language for a non-technical merchant.
type InfoSection = { title: string; body: string };

const INFO: Record<string, InfoSection> = {
  notifications: {
    title: 'Ajustes de notificaciones',
    body:
      'Lucas no te llena de notificaciones. La única alerta es el aviso fijo que aparece cuando activas "Escuchar Lucas", que sirve para que el teléfono no apague el micrófono mientras te escucha.\n\nPuedes activar o desactivar esa escucha con el botón 🎙️ "Escuchar Lucas" de esta misma pantalla. Si lo apagas, no verás ninguna notificación.',
  },
  howto: {
    title: 'Cómo usar el app',
    body:
      '1. Anota una venta o un gasto con el botón ＋ del inicio, o dile a Lucas por voz: "Lucas, vendí 20 soles de gaseosa".\n\n2. ¿Fiaste algo? Ve a Fiados y anótalo, o di: "Lucas, fié 10 de azúcar a doña Rosario". Cuando te paguen, toca al cliente y marca "Pagó".\n\n3. ¿Te equivocaste? En el Historial toca cualquier registro para corregir el monto o borrarlo; en Fiados toca al cliente y luego "Editar".\n\n4. Tu saldo se actualiza solito con cada movimiento.',
  },
  privacy: {
    title: 'Privacidad de mis datos',
    body:
      'Tus datos son tuyos. Todo lo que anotas se guarda primero en tu propio teléfono, así la app funciona aunque no tengas internet.\n\nCuando hay conexión, se hace una copia de seguridad en nuestro servidor para que no pierdas nada si cambias de teléfono. No vendemos ni compartimos tu información con nadie.\n\nEl micrófono solo escucha cuando tú activas "Escuchar Lucas", y se usa únicamente para anotar tus ventas.',
  },
  help: {
    title: 'Ayuda',
    body:
      '¿Necesitas una mano?\n\n• Revisa "Cómo usar el app" aquí mismo para los pasos básicos.\n• Si algo no cuadra en tu saldo, entra al Historial y revisa o corrige el registro.\n\n¿Sigues con dudas? Escríbenos a soporte@lucas.app y te ayudamos.',
  },
};

export function PerfilPage() {
  const navigation = useNavigation();
  const user = useUserStore((s) => s.user);
  const daysActive = useDaysActive();
  const wakeEnabled = useWakeWordStore((s) => s.enabled);
  const setWakeEnabled = useWakeWordStore((s) => s.setEnabled);
  const [info, setInfo] = useState<InfoSection | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Wipe this device's session + all local data, then send the user back to the
  // Splash screen. We warn first because, without the recovery code saved, an
  // account whose device id can't be re-derived (new phone) is unrecoverable.
  function confirmLogout() {
    Alert.alert(
      'Cerrar sesión',
      'Se borrarán los datos de esta cuenta en este teléfono. Si no guardaste tu código de respaldo, no podrás recuperarla. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await logout();
              // 'Splash' lives in the ROOT stack, above these tabs, so reset the
              // parent navigator (fall back to this one if there's no parent).
              const target = navigation.getParent() ?? navigation;
              target.dispatch(
                CommonActions.reset({ index: 0, routes: [{ name: 'Splash' }] }),
              );
            } catch {
              setLoggingOut(false);
              Alert.alert('Ups', 'No se pudo cerrar la sesión. Inténtalo de nuevo.');
            }
          },
        },
      ],
    );
  }
  const initials = user.name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2);

  // Ask for the microphone permission the moment the user opts in. If it's
  // denied we leave the switch off so it never shows "on" while deaf.
  // Show this device's recovery code (fetched lazily — it creates the device
  // credential if needed). Lets the user save their account to move phones.
  async function openRecoveryCode() {
    setCode(null);
    setCodeOpen(true);
    try {
      setCode(await getRecoveryCode());
    } catch {
      setCode(null);
    }
  }

  async function shareCode() {
    if (!code) return;
    try {
      await Share.share({
        message: `Mi código de respaldo de Lucas (guárdalo en privado):\n\n${code}`,
      });
    } catch {
      // user cancelled the share sheet — nothing to do
    }
  }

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
        'Para que Lucas te escuche necesitas permitir el micrófono. Actívalo en los ajustes del teléfono e inténtalo de nuevo.',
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
            <Text style={styles.voiceTitle}>Escuchar "Lucas"</Text>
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
          <ProfileRow icon="💾" title="Código de respaldo (cambiar de teléfono)" onPress={openRecoveryCode} />
          <ProfileRow icon="⚙️" title="Ajustes de notificaciones" onPress={() => setInfo(INFO.notifications)} />
          <ProfileRow icon="📲" title="Cómo usar el app" onPress={() => setInfo(INFO.howto)} />
          <ProfileRow icon="🔒" title="Privacidad de mis datos" onPress={() => setInfo(INFO.privacy)} />
          <ProfileRow icon="❓" title="Ayuda" last onPress={() => setInfo(INFO.help)} />
        </View>

        <Pressable
          style={({ pressed }) => [styles.logout, pressed && { opacity: 0.6 }]}
          onPress={confirmLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color={FC.red} />
          ) : (
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          )}
        </Pressable>

        <Text style={styles.versionText}>Lucas · v1.0 · {user.city}, Perú</Text>
      </ScrollView>

      <Modal visible={info != null} transparent animationType="slide" onRequestClose={() => setInfo(null)}>
        <View style={styles.infoBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setInfo(null)} />
        </View>
        <View style={styles.infoSheet}>
          <View style={styles.infoHandleRow}>
            <View style={styles.infoHandle} />
          </View>
          <View style={styles.infoHeaderRow}>
            <Text style={styles.infoTitle}>{info?.title}</Text>
            <Pressable onPress={() => setInfo(null)} style={styles.infoCloseBtn}>
              <Close />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}>
            <Text style={styles.infoBody}>{info?.body}</Text>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={codeOpen} transparent animationType="slide" onRequestClose={() => setCodeOpen(false)}>
        <View style={styles.infoBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setCodeOpen(false)} />
        </View>
        <View style={styles.infoSheet}>
          <View style={styles.infoHandleRow}>
            <View style={styles.infoHandle} />
          </View>
          <View style={styles.infoHeaderRow}>
            <Text style={styles.infoTitle}>Código de respaldo</Text>
            <Pressable onPress={() => setCodeOpen(false)} style={styles.infoCloseBtn}>
              <Close />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}>
            <Text style={styles.infoBody}>
              Guárdalo en un lugar seguro (mensajes, notas…). Si cambias de teléfono o reinstalas
              la app, pégalo en la pantalla de inicio para recuperar TODOS tus datos.{'\n\n'}
              Es tu llave privada: no se la compartas a nadie.
            </Text>
            {code == null ? (
              <ActivityIndicator color={FC.green} style={{ marginTop: 24 }} />
            ) : (
              <>
                <View style={styles.codeBox}>
                  <Text selectable style={styles.codeText}>
                    {code}
                  </Text>
                </View>
                <Pressable style={styles.shareBtn} onPress={shareCode}>
                  <Text style={styles.shareBtnText}>Compartir / Guardar</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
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
  infoBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,20,25,0.45)' },
  infoSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '80%',
    backgroundColor: FC.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  infoHandleRow: { alignItems: 'center', paddingVertical: 10 },
  infoHandle: { width: 36, height: 4, borderRadius: 999, backgroundColor: FC.border },
  infoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  infoTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: FC.ink, letterSpacing: -0.4 },
  infoCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: FC.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBody: { fontSize: 14.5, color: FC.inkSoft, lineHeight: 22, fontWeight: '500' },
  codeBox: {
    marginTop: 18,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
    padding: 16,
  },
  codeText: {
    fontSize: 15,
    color: FC.ink,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  shareBtn: {
    marginTop: 14,
    backgroundColor: FC.green,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  shareBtnText: { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
});
