import { useEffect } from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ensureSession, wakeBackend, flushOutbox } from '@shared/api';
import { useUserStore } from '@entities/user';
import { RootNavigator } from './navigation/RootNavigator';
import { RegisterFlow } from '@features/register-transaction';
import { useDeepLinkBoot } from './hooks/useDeepLinkBoot';
import { useHydration } from './hooks/useHydration';
import { useWakeWord } from './hooks/useWakeWord';

export default function App() {
  const hydrated = useHydration();
  const onboardingDone = useUserStore((s) => s.onboardingDone);

  // Only honor register shortcuts once the session is restored and set up,
  // so the voice modal never opens on top of the splash/onboarding.
  useDeepLinkBoot(hydrated && onboardingDone);

  // Start/stop the always-on "Lucas" listener per the user's opt-in setting.
  useWakeWord(hydrated && onboardingDone);

  // Once onboarding is done: send the "wake up" ping (the backend sleeps when
  // idle and can take ~30s to cold-start), establish the device session, then
  // drain any writes queued while offline. All non-blocking and failure-tolerant:
  // the app stays fully usable offline and just keeps retrying the sync.
  useEffect(() => {
    if (!hydrated || !onboardingDone) return;
    wakeBackend();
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
