import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { Button, FinCoach } from '@shared/ui';
import { LinearGradient } from '@widgets/BalanceCards';

type Props = { onStart: () => void };

export function SplashPage({ onStart }: Props) {
  return (
    <LinearGradient
      colors={['#FAFAF7', FC.greenTint]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.root}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.center}>
          <FinCoach size={84} />
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.brand}>FinCoach</Text>
            <Text style={styles.tagline}>TU NEGOCIO, CLARO COMO EL AGUA</Text>
          </View>
          <Text style={styles.headline}>Sabe exactamente cuánto ganas cada día.</Text>
        </View>
        <View style={styles.footer}>
          <Button variant="green" onPress={onStart}>
            Empezar gratis
          </Button>
          <Pressable style={{ paddingVertical: 8, alignItems: 'center' }}>
            <Text style={styles.loginText}>
              ¿Ya tienes cuenta? <Text style={styles.loginLink}>Ingresar</Text>
            </Text>
          </Pressable>
        </View>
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
});
