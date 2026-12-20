import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

export function AeroInput({ style, editable, onFocus, onBlur, ...props }: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor="#527287"
      selectionColor="#7cc9ed"
      {...props}
      editable={editable}
      style={[style, focused && editable !== false && styles.focus]}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
    />
  );
}

const styles = StyleSheet.create({
  focus: {
    backgroundColor: '#f5fdff', borderColor: '#3e95c6',
    boxShadow: 'inset 0 2px 6px #236f9f44, 0 0 8px #73d5ffb3',
  },
});
