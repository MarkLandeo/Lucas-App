import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ensureSession, flushOutbox, restoreFromBackend, localStoresAreEmpty, isSignedOut } from '@shared/api';
import { useUserStore } from '@entities/user';
import { RootNavigator, type RootStackParamList } from './navigation/RootNavigator';
import { RegisterFlow } from '@features/register-transaction';
import { useDeepLinkBoot } from './hooks/useDeepLinkBoot';
import { useHydration } from './hooks/useHydration';
import { useWakeWord } from './hooks/useWakeWord';
import { useBackendWarmup } from './hooks/useBackendWarmup';

export default function App() {
  const hydrated = useHydration();
  const onboardingDone = useUserStore((s) => s.onboardingDone);
  const navRef = useNavigationContainerRef<RootStackParamList>();
  const restoreTried = useRef(false);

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

  // Fresh install with nothing local yet: try to pull this device's data back
  // from the backend (a reinstall on the same phone re-claims its account). If it
  // finds data it rehydrates the stores, flips onboardingDone, and we jump
  // straight to the app. Non-blocking — the user can start onboarding meanwhile.
  useEffect(() => {
    if (!hydrated || onboardingDone || restoreTried.current) return;
    if (!localStoresAreEmpty()) return;
    restoreTried.current = true;
    void (async () => {
      // Respect an explicit logout: don't silently re-claim the device's account
      // (its credential is derived from the stable device id, so a restore would
      // otherwise undo the logout on the very next launch).
      if (await isSignedOut()) return;
      const restored = await restoreFromBackend();
      if (restored && navRef.isReady()) {
        navRef.reset({ index: 0, routes: [{ name: 'Main' }] });
      }
    })();
  }, [hydrated, onboardingDone, navRef]);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: FC.bg }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <NavigationContainer ref={navRef}>
          <RootNavigator initialRouteName={onboardingDone ? 'Main' : 'Splash'} />
          <RegisterFlow />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
