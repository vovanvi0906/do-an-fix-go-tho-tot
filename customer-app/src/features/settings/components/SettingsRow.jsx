import React from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';

export function SettingsRow({
  icon, iconColor, iconBg, title, subtitle, type = 'link',
  value, disabled, badgeText, badgeTone = 'neutral', onPress, onValueChange, nativeID,
}) {
  const { colors } = useAppTheme();
  const resolvedColor = iconColor || colors.primary;
  const resolvedBg = iconBg || colors.primaryLight;
  const isBadgeOk = badgeTone === 'success';

  const content = (
    <View style={styles.row}>
      <View style={[styles.iconBox, { backgroundColor: resolvedBg }]}>
        <Ionicons name={icon} size={19} color={resolvedColor} />
      </View>
      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: colors.textDark }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.textSub }]}>{subtitle}</Text> : null}
      </View>
      {type === 'switch' ? (
        <Switch
          accessibilityLabel={title}
          value={!!value}
          disabled={disabled}
          onValueChange={onValueChange}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor="#FFFFFF"
        />
      ) : (
        <View style={styles.rightCluster}>
          {badgeText ? (
            <View style={[styles.badge, { backgroundColor: isBadgeOk ? colors.emeraldLight : colors.surfaceMuted }]}>
              <Text style={[styles.badgeText, { color: isBadgeOk ? colors.emerald : colors.textSub }]}>
                {badgeText}
              </Text>
            </View>
          ) : null}
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </View>
      )}
    </View>
  );

  if (type === 'switch') return <View nativeID={nativeID}>{content}</View>;
  return (
    <TouchableOpacity nativeID={nativeID} activeOpacity={0.7} onPress={onPress} disabled={disabled}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  textBlock: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600' },
  subtitle: { fontSize: 12.5, lineHeight: 17 },
  rightCluster: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
