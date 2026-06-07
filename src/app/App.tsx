import { useEffect } from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ensureSession, flushOutbox } from '@shared/api';
import { useUserStore } from '@entities/user';
import { RootNavigator } from './navigation/RootNavigator';
import { RegisterFlow } from '@features/register-transaction';
import { useDeepLinkBoot } from './hooks/useDeepLinkBoot';
import { useHydration } from './hooks/useHydration';
import { useWakeWord } from './hooks/useWakeWord';
import { useBackendWarmup } from './hooks/useBackendWarmup';

export default function App() {
  const hydrated = useHydration();
  const onboardingDone = useUserStore((s) => s.onboardingDone);

  // Only honor register shortcuts once the session is restored and set up,
  // so the voice modal never opens on top of the splash/onboarding.
  useDeepLinkBoot(hydrated && onboardingDone);

  // Start/stop the always-on "Lucas" listener per the user's opt-in setting.
  useWakeWord(hydrated && onboardingDone);

  // Keep the (free-tier, sleeps-when-idle) backend warm while the app is in use,
  // so a voice command never hits a ~30s cold start. Gentle + foreground-only.
  useBackendWarmup(hydrated && onboardingDone);

  // Once onboarding is done: establish the device session, then drain any writes
  // queued while offline. Non-blocking and failure-tolerant: the app stays fully
  // usable offline and just keeps retrying the sync.
  useEffect(() => {
    if (!hydrated || !onboardingDone) return;
    void ensureSession().then((token) => {
      if (token) flushOutbox();
    });
  }, [hydrated, onboardingDone]);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: FC.bg }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <NavigationContainer>
          <RootNavigator initialRouteName={onboardingDone ? 'Main' : 'Splash'} />
          <RegisterFlow />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
