import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';

export function ProfileStatsStrip({ rewardPoints, hasPhone }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.statsStrip, { borderTopColor: colors.divider }]}>
      <View style={styles.statItem}>
        <View style={[styles.statIcon, { backgroundColor: colors.amberLight }]}>
          <Ionicons name="sparkles" size={14} color={colors.amber} />
        </View>
        <View>
          <Text style={[styles.statLabel, { color: colors.textSub }]}>FixCoins</Text>
          <Text style={[styles.statValue, { color: colors.textDark }]}>{rewardPoints} xu</Text>
        </View>
      </View>

      <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

      <View style={styles.statItem}>
        <View style={[styles.statIcon, { backgroundColor: colors.primaryLight }]}>
          <Ionicons name="person-circle-outline" size={15} color={colors.primary} />
        </View>
        <View>
          <Text style={[styles.statLabel, { color: colors.textSub }]}>Hồ sơ</Text>
          <Text style={[styles.statValue, { color: colors.textDark }]}>
            {hasPhone ? 'Đã xác thực' : 'Chưa đầy đủ'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statsStrip: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1 },
  statItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statLabel: { fontSize: 11, fontWeight: '500' },
  statValue: { fontSize: 13, fontWeight: '700' },
  statDivider: { width: 1, height: 26, marginHorizontal: 10 },
});
