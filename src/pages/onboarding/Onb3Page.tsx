import { useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { Button } from '@shared/ui';
import { OnbHeader } from '@features/onboarding';
import { useUserStore } from '@entities/user';
import { useBalanceStore } from '@entities/balance';

type Props = { onNext: () => void; onBack: () => void };

export function Onb3Page({ onNext, onBack }: Props) {
  const initial = useRef(useUserStore.getState().onboarding).current;
  const setOnboarding = useUserStore.getState().setOnboarding;
  const commit = useUserStore.getState().commitOnboarding;
  const setCapital = useBalanceStore.getState().setCapital;
  const [capital, setCapitalLocal] = useState(initial.capital);

  function handleNext() {
    setOnboarding({ capital });
    commit();
    const n = parseFloat(capital) || 0;
    setCapital(n);
    onNext();
  }

  return (
    <SafeAreaView style={styles.root}>
      <OnbHeader step={3} onBack={onBack} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <Text style={styles.title}>¿Con cuánto abriste tu negocio hoy?</Text>
            <Text style={styles.subtitle}>
              Eso es lo que metiste de tu bolsillo para empezar.
            </Text>
          </View>

          <View style={styles.amountCard}>
            <Text style={styles.eyebrow}>CAPITAL INICIAL</Text>
            <View style={styles.amountRow}>
              <Text style={styles.currency}>S/</Text>
              <TextInput
                value={capital}
                onChangeText={(v) => setCapitalLocal(v.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={FC.inkMuted}
                style={styles.amountInput}
              />
            </View>
          </View>

          <View style={styles.tip}>
            <Text>💡</Text>
            <Text style={styles.tipText}>Puedes cambiarlo después en tu perfil.</Text>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button variant="green" onPress={handleNext}>
            ¡Listo, empezar!
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  body: {
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -1,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    color: FC.inkSoft,
    marginTop: 10,
    lineHeight: 21,
  },
  amountCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    gap: 6,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: FC.inkMuted,
    letterSpacing: 0.5,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  currency: {
    fontSize: 26,
    color: FC.inkSoft,
    fontWeight: '600',
  },
  amountInput: {
    width: 160,
    fontSize: 56,
    fontWeight: '700',
    color: FC.green,
    textAlign: 'center',
    letterSpacing: -2,
    paddingVertical: 0,
  },
  tip: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: FC.yellow,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: '#854d0e',
    fontWeight: '500',
    lineHeight: 19,
  },
  footer: { paddingHorizontal: 24, paddingBottom: 20, paddingTop: 16 },
});
