import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FC } from '@shared/config';
import { SplashPage } from '@pages/splash';
import { Onb1Page, Onb2Page, Onb3Page } from '@pages/onboarding';
import { FiadosScreen } from '@pages/fiados';
import { MainTabs } from './MainTabs';

export type RootStackParamList = {
  Splash: undefined;
  Onb1: undefined;
  Onb2: undefined;
  Onb3: undefined;
  Main: undefined;
  Fiados: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type Props = { initialRouteName?: keyof RootStackParamList };

export function RootNavigator({ initialRouteName = 'Splash' }: Props) {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: FC.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Splash">
        {({ navigation }) => (
          <SplashPage
            onStart={() => navigation.navigate('Onb1')}
            onRestored={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Onb1">
        {({ navigation }) => (
          <Onb1Page
            onNext={() => navigation.navigate('Onb2')}
            onBack={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Onb2">
        {({ navigation }) => (
          <Onb2Page
            onNext={() => navigation.navigate('Onb3')}
            onBack={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Onb3">
        {({ navigation }) => (
          <Onb3Page
            onNext={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
            onBack={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="Fiados" component={FiadosScreen} />
    </Stack.Navigator>
  );
}
