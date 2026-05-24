import { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { Button, TextInput } from '@shared/ui';
import { OnbHeader } from '@features/onboarding';
import { useUserStore } from '@entities/user';

type Props = { onNext: () => void; onBack: () => void };

export function Onb1Page({ onNext, onBack }: Props) {
  // Read once on mount and keep input state local so typing doesn't trigger
  // a store update → re-render cycle that on new-arch can drop keyboard focus.
  const initial = useRef(useUserStore.getState().onboarding).current;
  const setOnboarding = useUserStore.getState().setOnboarding;
  const [name, setName] = useState(initial.name);
  const [business, setBusiness] = useState(initial.business);
  const [city, setCity] = useState(initial.city);
  const [nameError, setNameError] = useState(false);

  function handleNext() {
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    setOnboarding({ name: name.trim(), business: business.trim(), city: city.trim() });
    onNext();
  }

  return (
    <SafeAreaView style={styles.root}>
      <OnbHeader step={1} onBack={onBack} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Primero, cuéntanos un poco de ti</Text>
          <View style={{ gap: 18 }}>
            <View>
              <Text style={styles.label}>¿Cómo te llamas?</Text>
              <TextInput
                value={name}
                onChange={(v) => {
                  setName(v);
                  if (v.trim()) setNameError(false);
                }}
                placeholder="María Fernández"
              />
              {nameError && (
                <Text style={styles.errorText}>Por favor ingresa tu nombre para continuar</Text>
              )}
            </View>
            <View>
              <Text style={styles.label}>¿Cómo se llama tu puesto o negocio?</Text>
              <TextInput
                value={business}
                onChange={setBusiness}
                placeholder="Puesto Fernández"
              />
            </View>
            <View>
              <Text style={styles.label}>¿En qué ciudad estás?</Text>
              <TextInput
                value={city}
                onChange={setCity}
                placeholder="Tarapoto"
              />
            </View>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button variant="green" onPress={handleNext}>
            Siguiente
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
    gap: 28,
    paddingBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -1,
    lineHeight: 32,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: FC.inkSoft,
    marginBottom: 8,
  },
  footer: { paddingHorizontal: 24, paddingBottom: 20, paddingTop: 16 },
  errorText: { fontSize: 12, color: FC.red ?? '#E53E3E', marginTop: 6, fontWeight: '500' },
});
