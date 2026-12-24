import { useState } from 'react';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface AuthTextFieldProps {
  label?: string;
  icon?: LucideIcon;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  /** Validation message shown directly below the field. */
  error?: string | null;
  helperText?: string;
  editable?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  keyboardType?: TextInputProps['keyboardType'];
  textContentType?: TextInputProps['textContentType'];
  secureTextEntry?: boolean;
  onToggleSecure?: () => void;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
  sheetBg?: string;
}

export function AuthTextField({
  label,
  icon: Icon,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  editable = true,
  autoCapitalize = 'none',
  autoComplete,
  keyboardType,
  textContentType,
  secureTextEntry = false,
  onToggleSecure,
  returnKeyType,
  onSubmitEditing,
  sheetBg,
}: AuthTextFieldProps) {
  const { colors } = useThemeColors();
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? colors.danger
    : focused
      ? colors.primary
      : colors.borderStrong;

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: colors.elevated,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            opacity: editable ? 1 : 0.6,
          },
        ]}
      >
        {label ? (
          <View
            style={[
              styles.floatingLabel,
              { backgroundColor: sheetBg ?? colors.surface },
            ]}
          >
            <AppText
              style={[
                styles.labelText,
                { color: focused ? colors.primary : colors.textSecondary },
              ]}
            >
              {label}
            </AppText>
          </View>
        ) : null}
        {Icon ? <Icon color={focused ? colors.primary : colors.muted} size={17} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          editable={editable}
          keyboardType={keyboardType}
          textContentType={textContentType}
          secureTextEntry={secureTextEntry}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label ?? placeholder}
          accessibilityHint={error ?? undefined}
          style={[styles.input, { color: colors.text }]}
        />
        {onToggleSecure ? (
          <Pressable
            onPress={onToggleSecure}
            accessibilityRole="button"
            accessibilityLabel={secureTextEntry ? 'Show password' : 'Hide password'}
            hitSlop={12}
          >
            {secureTextEntry ? (
              <Eye color={colors.muted} size={18} />
            ) : (
              <EyeOff color={colors.muted} size={18} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText
          tone="danger"
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.feedback}
        >
          {error}
        </AppText>
      ) : helperText ? (
        <AppText tone="muted" style={styles.feedback}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 4,
    gap: 4,
  },
  inputBox: {
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    position: 'relative',
  },
  floatingLabel: {
    position: 'absolute',
    top: -9,
    left: 12,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  labelText: {
    fontSize: 11,
    fontWeight: '600',
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  feedback: {
    fontSize: 12,
    marginLeft: 4,
  },
});
