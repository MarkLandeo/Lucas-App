import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';
import { FC } from '@shared/config';
import { HomeIcon, HistoryIcon, ScoreIcon, ProfileIcon, ChartIcon } from '@shared/ui';
import { HomePage } from '@pages/home';
import { HistorialPage } from '@pages/historial';
import { ResumenPage } from '@pages/resumen';
import { ScorePage } from '@pages/score';
import { PerfilPage } from '@pages/perfil';

export type MainTabsParamList = {
  Inicio: undefined;
  Historial: undefined;
  Resumen: undefined;
  Score: undefined;
  Perfil: undefined;
};

const Tab = createBottomTabNavigator<MainTabsParamList>();

type IconCmp = (props: { size?: number; color?: string }) => React.ReactNode;

function makeTabBarIcon(Icon: IconCmp) {
  return ({ color, size }: { color: string; size: number }) => <Icon size={size} color={color} />;
}

function makeTabBarLabel(label: string) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <Text
      style={{
        fontSize: 10.5,
        color,
        fontWeight: focused ? '600' : '500',
        letterSpacing: -0.1,
        marginBottom: 4,
      }}
    >
      {label}
    </Text>
  );
}

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: FC.green,
        tabBarInactiveTintColor: FC.inkMuted,
        tabBarStyle: {
          backgroundColor: 'rgba(255,255,255,0.98)',
          borderTopWidth: 1,
          borderTopColor: FC.border,
          height: 64,
          paddingTop: 8,
        },
      }}
    >
      <Tab.Screen
        name="Inicio"
        component={HomePage}
        options={{
          tabBarIcon: makeTabBarIcon(HomeIcon as IconCmp),
          tabBarLabel: makeTabBarLabel('Inicio'),
        }}
      />
      <Tab.Screen
        name="Historial"
        component={HistorialPage}
        options={{
          tabBarIcon: makeTabBarIcon(HistoryIcon as IconCmp),
          tabBarLabel: makeTabBarLabel('Historial'),
        }}
      />
      <Tab.Screen
        name="Resumen"
        component={ResumenPage}
        options={{
          tabBarIcon: makeTabBarIcon(ChartIcon as IconCmp),
          tabBarLabel: makeTabBarLabel('Resumen'),
        }}
      />
      <Tab.Screen
        name="Score"
        component={ScorePage}
        options={{
          tabBarIcon: makeTabBarIcon(ScoreIcon as IconCmp),
          tabBarLabel: makeTabBarLabel('Score'),
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={PerfilPage}
        options={{
          tabBarIcon: makeTabBarIcon(ProfileIcon as IconCmp),
          tabBarLabel: makeTabBarLabel('Perfil'),
        }}
      />
    </Tab.Navigator>
  );
}
