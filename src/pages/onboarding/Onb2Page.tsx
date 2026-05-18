import { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { Button, TextInput } from '@shared/ui';
import { OnbHeader, CategoryGrid } from '@features/onboarding';
import { useUserStore } from '@entities/user';

type Props = { onNext: () => void; onBack: () => void };

export function Onb2Page({ onNext, onBack }: Props) {
  const initial = useRef(useUserStore.getState().onboarding).current;
  const setOnboarding = useUserStore.getState().setOnboarding;
  const [category, setCategory] = useState(initial.category);

  function pick(label: string) {
    setCategory(label);
  }

  function handleNext() {
    setOnboarding({ category: category.trim() });
    onNext();
  }

  return (
    <SafeAreaView style={styles.root}>
      <OnbHeader step={2} onBack={onBack} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>¿Qué vendes en tu puesto?</Text>
          <View>
            <Text style={styles.label}>Escribe o elige uno:</Text>
            <TextInput
              value={category}
              onChange={setCategory}
              placeholder="Ropa y accesorios"
            />
          </View>
          <View>
            <Text style={styles.subhead}>Ejemplos rápidos</Text>
            <CategoryGrid value={category} onChange={pick} />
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: FC.inkSoft,
    marginBottom: 8,
  },
  subhead: {
    fontSize: 13,
    fontWeight: '600',
    color: FC.inkSoft,
    marginBottom: 12,
  },
  footer: { paddingHorizontal: 24, paddingBottom: 20, paddingTop: 16 },
});
