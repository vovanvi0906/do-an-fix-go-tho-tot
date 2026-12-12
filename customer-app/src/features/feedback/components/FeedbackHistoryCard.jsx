import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { FEEDBACK_CATEGORY_MAP, FEEDBACK_STATUS_META } from '../constants/feedbackCategories';

export function FeedbackHistoryCard({ feedbacks, loading }) {
  const { colors } = useAppTheme();

  if (loading) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (!feedbacks.length) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="chatbubbles-outline" size={28} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.textDark }]}>Chưa có góp ý nào</Text>
        <Text style={[styles.emptySub, { color: colors.textSub }]}>
          Các góp ý bạn gửi và phản hồi từ Admin sẽ hiển thị tại đây.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.listWrap}>
      {feedbacks.map((item) => {
        const cat = FEEDBACK_CATEGORY_MAP[item.category];
        const status = FEEDBACK_STATUS_META[item.status] || FEEDBACK_STATUS_META.NEW;
        const badgeBg = status.tone === 'emerald' ? colors.emeraldLight : status.tone === 'primary' ? colors.primaryLight : colors.amberLight;
        const badgeColor = status.tone === 'emerald' ? colors.emerald : status.tone === 'primary' ? colors.primary : colors.amber;

        return (
          <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.topRow}>
              <Text style={[styles.catBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                {cat?.label || item.category}
              </Text>
              <Text style={[styles.statusBadge, { color: badgeColor, backgroundColor: badgeBg }]}>
                {status.label}
              </Text>
            </View>
            <Text style={[styles.title, { color: colors.textDark }]}>{item.title}</Text>
            <Text style={[styles.content, { color: colors.textSub }]}>{item.content}</Text>
            {item.adminReply ? (
              <View style={[styles.replyBox, { backgroundColor: colors.emeraldLight, borderColor: colors.emerald }]}>
                <Text style={[styles.replyLabel, { color: colors.emerald }]}>
                  Phản hồi từ {item.repliedByName || 'Quản trị viên FixGo'}:
                </Text>
                <Text style={[styles.replyText, { color: colors.textDark }]}>{item.adminReply}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: { borderRadius: radius.card, borderWidth: 1, padding: spacing.section, alignItems: 'center', gap: spacing.xs },
  emptyTitle: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  emptySub: { fontSize: typography.caption.fontSize, textAlign: 'center' },
  listWrap: { gap: spacing.md },
  itemCard: { borderRadius: radius.card, borderWidth: 1, padding: spacing.md, gap: spacing.xs },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  catBadge: { fontSize: typography.caption.fontSize, fontWeight: '700', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.compact },
  statusBadge: { fontSize: typography.caption.fontSize, fontWeight: '700', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill },
  title: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  content: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  replyBox: { marginTop: spacing.xs, padding: spacing.sm, borderRadius: radius.control, borderLeftWidth: 3, gap: spacing.xs },
  replyLabel: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  replyText: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
});
