import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../src/theme';
import {
  HotlineCard,
  FeedbackFormCard,
  FeedbackHistoryCard,
  useCustomerFeedback,
} from '../../src/features/feedback';

export default function CustomerSupportAndFeedbackScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const {
    category, setCategory, title, setTitle, content, setContent,
    feedbacks, loadingList, submitting, submitFeedback, callHotline,
  } = useCustomerFeedback();

  return (
    <SafeAreaView nativeID="customer-help-feedback-screen" style={[styles.safeArea, { backgroundColor: colors.canvas }]} edges={['top']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          nativeID="btn-help-back"
          style={[styles.backBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textDark} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textDark }]}>Đóng góp ý kiến & Hỗ trợ</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <HotlineCard onCall={callHotline} />
        <FeedbackFormCard
          category={category}
          onSelectCategory={setCategory}
          title={title}
          onChangeTitle={setTitle}
          content={content}
          onChangeContent={setContent}
          submitting={submitting}
          onSubmit={submitFeedback}
        />
        <Text style={[styles.sectionTitle, { color: colors.textSub }]}>Góp ý đã gửi & Phản hồi</Text>
        <FeedbackHistoryCard feedbacks={feedbacks} loading={loadingList} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  headerTitle: { fontSize: 16.5, fontWeight: '700' },
  headerSpacer: { width: 38 },
  scrollContent: { padding: 16, paddingBottom: 36 },
  sectionTitle: {
    fontSize: 12.5, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.6, marginBottom: 10, marginLeft: 4,
  },
});
