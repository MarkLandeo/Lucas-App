import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { Button, Lucas, Close } from '@shared/ui';
import { adoptRecoveryCode, restoreFromBackend } from '@shared/api';
import { LinearGradient } from '@widgets/BalanceCards';

type Props = { onStart: () => void; onRestored: () => void };

type RestoreStatus = 'idle' | 'working' | 'error';

export function SplashPage({ onStart, onRestored }: Props) {
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [status, setStatus] = useState<RestoreStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function submitRestore() {
    setStatus('working');
    setErrorMsg('');
    const adopted = await adoptRecoveryCode(codeInput);
    if (!adopted) {
      setStatus('error');
      setErrorMsg('El código no es válido. Revisa que lo hayas copiado completo.');
      return;
    }
    const restored = await restoreFromBackend();
    if (restored) {
      setRestoreOpen(false);
      onRestored();
      return;
    }
    setStatus('error');
    setErrorMsg('No pudimos recuperar tus datos. Revisa tu conexión a internet e inténtalo de nuevo.');
  }

  return (
    <LinearGradient
      colors={['#FAFAF7', FC.greenTint]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.root}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.center}>
          <Lucas size={84} />
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.brand}>Lucas</Text>
            <Text style={styles.tagline}>TU NEGOCIO, CLARO COMO EL AGUA</Text>
          </View>
          <Text style={styles.headline}>Sabe exactamente cuánto ganas cada día.</Text>
        </View>
        <View style={styles.footer}>
          <Button variant="green" onPress={onStart}>
            Empezar gratis
          </Button>
          <Pressable
            style={{ paddingVertical: 8, alignItems: 'center' }}
            onPress={() => {
              setStatus('idle');
              setErrorMsg('');
              setRestoreOpen(true);
            }}
          >
            <Text style={styles.loginText}>
              ¿Ya usabas Lucas? <Text style={styles.loginLink}>Restaurar con código</Text>
            </Text>
          </Pressable>
        </View>

        <Modal
          visible={restoreOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setRestoreOpen(false)}
        >
          <KeyboardAvoidingView
            style={styles.modalWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          >
            <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setRestoreOpen(false)} />
            <View style={styles.sheet}>
            <View style={styles.headerRow}>
              <Text style={styles.sheetTitle}>Restaurar mis datos</Text>
              <Pressable onPress={() => setRestoreOpen(false)} style={styles.closeBtn}>
                <Close />
              </Pressable>
            </View>
            <Text style={styles.sheetBody}>
              Pega aquí tu código de respaldo (lo encuentras en Perfil → Código de respaldo en tu
              teléfono anterior) para recuperar todas tus ventas, gastos y fiados.
            </Text>
            <TextInput
              value={codeInput}
              onChangeText={setCodeInput}
              placeholder="LUCAS1-…"
              placeholderTextColor={FC.inkMuted}
              autoCapitalize="none"
              autoCorrect={false}
              multiline
              style={styles.input}
            />
            {status === 'error' ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            <Pressable
              style={[styles.restoreBtn, (status === 'working' || !codeInput.trim()) && { opacity: 0.6 }]}
              disabled={status === 'working' || !codeInput.trim()}
              onPress={submitRestore}
            >
              {status === 'working' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.restoreBtnText}>Recuperar mis datos</Text>
              )}
            </Pressable>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 28,
  },
  brand: {
    fontSize: 30,
    fontWeight: '700',
    color: FC.green,
    letterSpacing: -1.2,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 13,
    color: FC.inkSoft,
    letterSpacing: 0.5,
    fontWeight: '500',
  },
  headline: {
    fontSize: 26,
    fontWeight: '600',
    color: FC.ink,
    lineHeight: 31,
    letterSpacing: -0.8,
    maxWidth: 280,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 30,
    gap: 14,
  },
  loginText: { fontSize: 14, color: FC.inkSoft, fontWeight: '500' },
  loginLink: { color: FC.green, fontWeight: '600' },
  modalWrap: {
    flex: 1,
    backgroundColor: 'rgba(15,20,25,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: FC.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 34,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: { flex: 1, fontSize: 19, fontWeight: '700', color: FC.ink, letterSpacing: -0.4 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: FC.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: { fontSize: 14, color: FC.inkSoft, lineHeight: 21, fontWeight: '500' },
  input: {
    marginTop: 16,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: FC.ink,
    minHeight: 64,
    textAlignVertical: 'top',
  },
  errorText: { marginTop: 10, fontSize: 13, color: FC.red, fontWeight: '500' },
  restoreBtn: {
    marginTop: 16,
    backgroundColor: FC.green,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  restoreBtnText: { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
});
