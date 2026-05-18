import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { HomeIcon, HistoryIcon, ScoreIcon, ProfileIcon } from '@shared/ui';

export type TabId = 'inicio' | 'historial' | 'score' | 'perfil';

type Props = {
  active: TabId;
  onChange: (id: TabId) => void;
};

const TABS: { id: TabId; label: string; Icon: typeof HomeIcon }[] = [
  { id: 'inicio', label: 'Inicio', Icon: HomeIcon },
  { id: 'historial', label: 'Historial', Icon: HistoryIcon },
  { id: 'score', label: 'Mi Score', Icon: ScoreIcon },
  { id: 'perfil', label: 'Perfil', Icon: ProfileIcon },
];

export function TabBar({ active, onChange }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
      {TABS.map((t) => {
        const isActive = active === t.id;
        const color = isActive ? FC.green : FC.inkMuted;
        return (
          <Pressable key={t.id} style={styles.tab} onPress={() => onChange(t.id)}>
            <t.Icon size={22} color={color} />
            <Text style={[styles.label, { color, fontWeight: isActive ? '600' : '500' }]}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 10,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderTopWidth: 1,
    borderTopColor: FC.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    gap: 4,
  },
  label: {
    fontSize: 10.5,
    letterSpacing: -0.1,
  },
});
