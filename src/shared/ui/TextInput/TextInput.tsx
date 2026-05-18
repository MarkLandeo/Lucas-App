import { memo, useState } from 'react';
import { View, TextInput as RNTextInput, Text, StyleSheet, TextInputProps } from 'react-native';
import { FC } from '../../config/tokens';

type Props = Omit<TextInputProps, 'onChangeText' | 'onChange' | 'value'> & {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  prefix?: string;
};

function TextInputImpl({ value, onChange, placeholder, prefix, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={focused ? containerFocused : styles.container}>
      {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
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

export const TextInput = memo(TextInputImpl);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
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

const containerFocused = StyleSheet.flatten([
  styles.container,
  { borderColor: FC.green },
]);
