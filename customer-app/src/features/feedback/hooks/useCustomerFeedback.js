import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { feedbackApi } from '../services/feedbackApi';

export function useCustomerFeedback() {
  const [category, setCategory] = useState('APP_FEEDBACK');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [feedbacks, setFeedbacks] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadFeedbacks = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await feedbackApi.listMine();
      setFeedbacks(list);
    } catch {
      setFeedbacks([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadFeedbacks();
  }, [loadFeedbacks]);

  const submitFeedback = useCallback(async () => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (cleanTitle.length < 4) {
      Alert.alert('Thiếu thông tin', 'Tiêu đề góp ý cần ít nhất 4 ký tự.');
      return;
    }
    if (cleanContent.length < 10) {
      Alert.alert('Thiếu thông tin', 'Nội dung góp ý cần ít nhất 10 ký tự để Admin nắm rõ.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await feedbackApi.create({ category, title: cleanTitle, content: cleanContent });
      setFeedbacks((prev) => [created, ...prev]);
      setTitle('');
      setContent('');
      Alert.alert('Cảm ơn bạn!', 'Góp ý đã được gửi tới Quản trị viên FixGo.');
    } catch (err) {
      const msg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message.join(', ')
        : err?.message;
      Alert.alert('Gửi thất bại', msg || 'Không thể gửi góp ý lúc này. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }, [category, title, content]);

  const callHotline = useCallback(() => {
    Alert.alert('Tổng đài FixGo 24/7', 'Kết nối trực tiếp tới tổng đài hỗ trợ 1900.6868?', [
      { text: 'Đóng', style: 'cancel' },
      { text: 'Gọi ngay', onPress: () => Linking.openURL('tel:19006868').catch(() => {}) },
    ]);
  }, []);

  return {
    category, setCategory, title, setTitle, content, setContent,
    feedbacks, loadingList, submitting, loadFeedbacks, submitFeedback, callHotline,
  };
}
