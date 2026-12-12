import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { FEEDBACK_CATEGORIES } from '../constants/feedbackCategories';

export function FeedbackFormCard({
  category, onSelectCategory, title, onChangeTitle, content, onChangeContent, submitting, onSubmit,
}) {
  const { colors } = useAppTheme();

  return (
    <View nativeID="feedback-form-card" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.textDark }]}>Gửi góp ý tới Admin</Text>
      <Text style={[styles.label, { color: colors.textSub }]}>Phân loại góp ý</Text>

      <View style={styles.chipGrid}>
        {FEEDBACK_CATEGORIES.map((item) => {
          const active = category === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              nativeID={`btn-feedback-cat-${item.key}`}
              activeOpacity={0.75}
              onPress={() => onSelectCategory(item.key)}
              style={[
                styles.chip,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                active && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
              ]}
            >
              <Ionicons name={item.icon} size={14} color={active ? colors.primary : colors.textSub} />
              <Text style={[styles.chipText, { color: active ? colors.primary : colors.textBody }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.label, { color: colors.textSub }]}>Tiêu đề</Text>
      <TextInput
        nativeID="input-feedback-title"
        value={title}
        onChangeText={onChangeTitle}
        placeholder="VD: Góp ý tối ưu nút đặt thợ nhanh"
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textDark }]}
        maxLength={150}
      />

      <Text style={[styles.label, { color: colors.textSub }]}>Nội dung chi tiết</Text>
      <TextInput
        nativeID="input-feedback-content"
        value={content}
        onChangeText={onChangeContent}
        placeholder="Mô tả góp ý, ý tưởng hoặc lỗi bạn gặp phải..."
        placeholderTextColor={colors.textMuted}
        multiline
        textAlignVertical="top"
        style={[styles.input, styles.textarea, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textDark }]}
        maxLength={2000}
      />

      <TouchableOpacity
        nativeID="btn-submit-feedback"
        activeOpacity={0.8}
        disabled={submitting}
        onPress={onSubmit}
        style={[styles.submitBtn, { backgroundColor: colors.primary }, submitting && { opacity: 0.7 }]}
      >
        {submitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="send" size={16} color="#FFFFFF" />
            <Text style={styles.submitText}>Gửi góp ý ngay</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  cardTitle: { fontSize: typography.body.fontSize, fontWeight: '700', marginBottom: spacing.sm },
  label: { fontSize: typography.caption.fontSize, fontWeight: '600', marginBottom: spacing.xs, marginTop: spacing.xs },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, borderRadius: radius.control, borderWidth: 1,
  },
  chipText: { fontSize: typography.caption.fontSize, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: radius.control, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: typography.caption.fontSize, marginBottom: spacing.xs },
  textarea: { minHeight: 96 },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    height: 46, borderRadius: radius.control, marginTop: spacing.sm,
  },
  submitText: { fontSize: typography.caption.fontSize, fontWeight: '700', color: '#FFFFFF' },
});
