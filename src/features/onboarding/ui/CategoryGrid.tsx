import { View, Pressable, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';

const CATEGORIES = [
  { id: 'frutas', label: 'Frutas y verduras', emoji: '🍎' },
  { id: 'ropa', label: 'Ropa y accesorios', emoji: '👗' },
  { id: 'carnes', label: 'Carnes y pescado', emoji: '🥩' },
  { id: 'abarrotes', label: 'Abarrotes', emoji: '🧴' },
  { id: 'comida', label: 'Comida preparada', emoji: '🍳' },
  { id: 'otro', label: 'Otro', emoji: '✨' },
];

type Props = {
  value: string;
  onChange: (label: string) => void;
};

export function CategoryGrid({ value, onChange }: Props) {
  return (
    <View style={styles.grid}>
      {CATEGORIES.map((c) => {
        const selected = value === c.label;
        return (
          <Pressable
            key={c.id}
            onPress={() => onChange(c.label)}
            style={[
              styles.btn,
              { backgroundColor: selected ? FC.green : '#fff', borderColor: selected ? FC.green : FC.border },
            ]}
          >
            <Text style={{ fontSize: 22 }}>{c.emoji}</Text>
            <Text
              style={[
                styles.label,
                { color: selected ? '#fff' : FC.ink },
              ]}
              numberOfLines={2}
            >
              {c.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  btn: {
    width: '47.5%',
    minHeight: 64,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
});
