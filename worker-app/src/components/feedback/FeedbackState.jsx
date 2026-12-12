import React from 'react';
import { Text, View } from 'react-native';
import { AlertCircle, Search } from 'lucide-react-native';
import { useAppTheme } from '../../theme';
import { Button } from '../ui/Button';
import { iconSize, radius, spacing, typography } from '../../theme/tokens';

export function FeedbackState({ title, description, actionText, onAction, error = false, nativeID }) {
  const { colors: C } = useAppTheme();
  const Icon = error ? AlertCircle : Search;
  return <View nativeID={nativeID} style={{ backgroundColor: error ? C.dangerBg : C.surface,
    borderWidth: 1, borderColor: error ? C.danger : C.border, borderRadius: radius.card,
    padding: spacing.section, gap: spacing.md, alignItems: 'center' }}>
    <Icon size={iconSize.large} color={error ? C.danger : C.textMuted} />
    <Text accessibilityRole="header" style={[typography.section, { color: C.text, textAlign: 'center' }]}>{title}</Text>
    <Text accessibilityRole={error ? 'alert' : undefined} style={[typography.body, { color: C.textSecondary, textAlign: 'center' }]}>{description}</Text>
    {onAction && actionText ? <Button secondary onPress={onAction}>{actionText}</Button> : null}
  </View>;
}
