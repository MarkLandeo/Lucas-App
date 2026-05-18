import { useState } from 'react';
import { View, TextInput as RNTextInput, Text, StyleSheet, TextInputProps } from 'react-native';
import { FC } from '../../config/tokens';

type Props = Omit<TextInputProps, 'onChangeText' | 'onChange' | 'value'> & {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  prefix?: string;
};

export function TextInput({ value, onChange, placeholder, prefix, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.container,
        {
          borderColor: focused ? FC.green : FC.border,
          ...(focused ? { shadowColor: FC.greenTint, shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } } : {}),
        },
      ]}
    >
      {prefix && <Text style={styles.prefix}>{prefix}</Text>}
      <RNTextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={FC.inkMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 16,
  },
  prefix: {
    fontSize: 16,
    color: FC.inkSoft,
    fontWeight: '600',
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: FC.ink,
    fontWeight: '500',
    letterSpacing: -0.2,
    paddingVertical: 0,
  },
});
