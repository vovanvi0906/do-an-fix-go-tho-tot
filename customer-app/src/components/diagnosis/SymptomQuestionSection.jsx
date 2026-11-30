import React, { useState } from 'react';
import { View, Text, Pressable, Modal, FlatList, TextInput, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme';

export default function SymptomQuestionSection({ questions, onAnswerQuestion, busy }) {
  const { colors } = useAppTheme();
  const [expanded, setExpanded] = useState(null);
  const [search, setSearch] = useState('');
  const [uncertain, setUncertain] = useState(false);

  if (!questions?.length) {
    return null;
  }

  const choose = (q, opt) => (
    <Pressable
      key={opt.value}
      nativeID={`diagnosis-choice-${opt.value}`}
      disabled={busy}
      onPress={() => { setExpanded(null); onAnswerQuestion(q.id, opt.value); }}
      style={[s.choiceBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Text style={{ color: colors.textDark, fontSize: 13.5, fontWeight: '600' }}>{opt.label}</Text>
      {opt.kind === 'REQUIRES_TECHNICIAN_CHECK' && <Text style={{ color: colors.textSub, fontSize: 11.5, marginTop: 2 }}>Cần thợ kiểm tra; ảnh chưa xác nhận nguyên nhân.</Text>}
    </Pressable>
  );

  return (
    <View nativeID="symptom-questions-container" style={s.wrap}>
      {questions.map((q) => (
        <View key={q.id} style={s.qBlock}>
          {!!q.options?.some(opt => opt.kind === 'VISUAL_OBSERVABLE') && (
            <View style={s.qBlock}>
              <Text style={[s.label, { color: colors.textDark }]}>Bạn trực tiếp nhìn thấy dấu hiệu nào?</Text>
              <Text style={{ color: colors.textSub, fontSize: 12 }}>Chỉ chọn điều bạn quan sát được. Bạn có thể sửa gợi ý của AI bằng lựa chọn này.</Text>
              {q.options.filter(opt => opt.kind === 'VISUAL_OBSERVABLE').slice(0, 4).map(opt => choose(q, opt))}
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => setUncertain(v => !v)} style={s.linkBtn}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12.5 }}>Không thấy rõ / chưa xác định</Text>
              </Pressable>
              {uncertain && <Text style={{ color: colors.textSub, fontSize: 12 }}>Không cần đoán dấu hiệu. Bạn mô tả tình trạng ở ô phía trên hoặc chọn biểu hiện hoạt động bên dưới.</Text>}
            </View>
          )}
          <Text style={[s.label, { color: colors.textDark }]}>{q.label}</Text>
          {q.options?.filter(opt => opt.kind !== 'VISUAL_OBSERVABLE').slice(0, 3).map(opt => choose(q, opt))}
          {q.options?.length > 3 && (
            <Pressable disabled={busy} onPress={() => { setSearch(''); setExpanded(q); }} style={s.linkBtn}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12.5 }}>Xem thêm triệu chứng</Text>
            </Pressable>
          )}
        </View>
      ))}
      <Modal visible={!!expanded} onRequestClose={() => setExpanded(null)} animationType="slide">
        <View style={[s.modalBody, { backgroundColor: colors.bg }]}>
          <Pressable onPress={() => setExpanded(null)} style={s.backBtn}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Quay lại</Text>
          </Pressable>
          <TextInput
            placeholder="Tìm triệu chứng"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            style={[s.modalInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textDark }]}
          />
          <FlatList
            data={(expanded?.options || []).filter(opt => opt.label.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')))}
            keyExtractor={opt => opt.value}
            renderItem={({ item }) => choose(expanded, item)}
            ListEmptyComponent={<Text style={{ color: colors.textSub, fontSize: 13 }}>Không có triệu chứng phù hợp. Bạn có thể chọn dịch vụ thủ công.</Text>}
          />
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 8, marginTop: 4 },
  qBlock: { gap: 6 },
  label: { fontSize: 13.5, fontWeight: '700' },
  choiceBtn: { padding: 12, borderRadius: 12, borderWidth: 1 },
  linkBtn: { paddingVertical: 8 },
  modalBody: { flex: 1, padding: 20, paddingTop: 48, gap: 10 },
  backBtn: { paddingVertical: 8 },
  modalInput: { padding: 12, borderWidth: 1, borderRadius: 12, fontSize: 14 },
});
