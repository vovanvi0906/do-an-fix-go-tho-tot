import { typography } from '../../../src/theme/tokens';
import React, { useMemo, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { FAQ_ITEMS, FEATURED_FAQ_IDS } from '../../../src/features/support/data';
import { HELP_TOPICS } from '../../../src/features/support/constants/categories';
import { searchFaq } from '../../../src/features/support/utils/searchFaq';
import { useSupportTheme } from '../../../src/features/support/hooks/useSupportTheme';
import { SupportScreen, SectionTitle } from '../../../src/features/support/components/SupportScreen';
import { SupportSearchInput } from '../../../src/features/support/components/SupportSearchInput';
import { SupportTopicGrid } from '../../../src/features/support/components/SupportTopicGrid';
import { FaqList } from '../../../src/features/support/components/FaqList';
import { SupportActionCard } from '../../../src/features/support/components/SupportActionCard';
import { EmergencyNotice } from '../../../src/features/support/components/EmergencyNotice';

// HELP-01..05, 19: Help Center home. FAQ content is static, versioned configuration (no DB needed for MVP).
export default function HelpCenterScreen() {
  const router = useRouter();
  const { C } = useSupportTheme();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const browsing = !query.trim() && !topic;
  const items = useMemo(() => {
    if (browsing && !showAll) return FAQ_ITEMS.filter((f) => FEATURED_FAQ_IDS.includes(f.id));
    return searchFaq(FAQ_ITEMS, query, topic);
  }, [browsing, showAll, query, topic]);
  const title = topic ? HELP_TOPICS.find((t) => t.topic === topic)?.label : query.trim() ? 'Kết quả tìm kiếm' : 'Câu hỏi thường gặp';
  const openTicket = (category) => router.push({ pathname: '/(worker)/support/new', params: category ? { category, source: 'faq' } : { source: 'help-center' } });
  const openAction = (action) => router.push(action.params ? { pathname: action.route, params: action.params } : action.route);

  return (
    <SupportScreen title="Trung tâm hỗ trợ" nativeID="help-center-screen">
      <Text accessibilityRole="header" style={{ fontSize: typography.title.fontSize, fontWeight: '700', color: C.ink }}>Chúng tôi có thể giúp gì?</Text>
      <SupportSearchInput value={query} onChange={setQuery} />
      <SectionTitle>Chủ đề hỗ trợ</SectionTitle>
      <SupportTopicGrid selected={topic} onSelect={setTopic} />
      <SectionTitle right={browsing ? (
        <TouchableOpacity nativeID="btn-faq-toggle-all" accessibilityRole="button" onPress={() => setShowAll((v) => !v)} hitSlop={8}>
          <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: C.green }}>{showAll ? 'Thu gọn' : 'Xem tất cả'}</Text>
        </TouchableOpacity>
      ) : null}>{title}</SectionTitle>
      <FaqList items={items} query={query.trim()} onAction={openAction} onTicket={openTicket} />
      {topic === 'SAFETY' || browsing ? <EmergencyNotice /> : null}
      <SectionTitle>Bạn vẫn cần hỗ trợ?</SectionTitle>
      <SupportActionCard onCreate={() => openTicket(null)} onTickets={() => router.push('/(worker)/support/tickets')} />
    </SupportScreen>
  );
}
