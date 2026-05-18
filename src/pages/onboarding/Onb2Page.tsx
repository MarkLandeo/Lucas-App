import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { Button, TextInput } from '@shared/ui';
import { OnbHeader, CategoryGrid } from '@features/onboarding';
import { useUserStore } from '@entities/user';

type Props = { onNext: () => void; onBack: () => void };

export function Onb2Page({ onNext, onBack }: Props) {
  const onboarding = useUserStore((s) => s.onboarding);
  const setOnboarding = useUserStore((s) => s.setOnboarding);

  return (
    <SafeAreaView style={styles.root}>
      <OnbHeader step={2} onBack={onBack} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body}>
        <Text style={styles.title}>¿Qué vendes en tu puesto?</Text>
        <View>
          <Text style={styles.label}>Escribe o elige uno:</Text>
          <TextInput
            value={onboarding.category}
            onChange={(v) => setOnboarding({ category: v })}
            placeholder="Ropa y accesorios"
          />
        </View>
        <View>
          <Text style={styles.subhead}>Ejemplos rápidos</Text>
          <CategoryGrid
            value={onboarding.category}
            onChange={(label) => setOnboarding({ category: label })}
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button variant="green" onPress={onNext}>
          Siguiente
        </Button>
      </View>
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
