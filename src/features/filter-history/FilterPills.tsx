import { View, Pressable, Text, ScrollView, StyleSheet } from 'react-native';
import { FC } from '@shared/config';

export type HistoryFilter = 'todo' | 'ventas' | 'gastos' | 'casa';

const FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'todo', label: 'Todo' },
  { id: 'ventas', label: 'Ventas' },
  { id: 'gastos', label: 'Gastos' },
  { id: 'casa', label: 'Casa' },
];

type Props = {
  active: HistoryFilter;
  onChange: (f: HistoryFilter) => void;
};

export function FilterPills({ active, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {FILTERS.map((f) => {
        const isActive = active === f.id;
        return (
          <Pressable
            key={f.id}
            onPress={() => onChange(f.id)}
            style={[
              styles.pill,
              {
                backgroundColor: isActive ? FC.green : '#fff',
                borderColor: isActive ? FC.green : FC.border,
              },
            ]}
          >
            <Text style={[styles.label, { color: isActive ? '#fff' : FC.ink }]}>{f.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  row: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 8,
    alignItems: 'center',
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    alignSelf: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
