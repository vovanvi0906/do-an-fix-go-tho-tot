import React from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

export function SupportSearchInput({ value, onChange }) {
  const { C } = useSupportTheme();
  return (
    <View nativeID="help-search-bar" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50,
      paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
      <Search size={20} color={C.muted} />
      <TextInput
        nativeID="input-help-search"
        value={value}
        onChangeText={onChange}
        placeholder="Tìm kiếm vấn đề hỗ trợ..."
        placeholderTextColor={C.muted}
        accessibilityLabel="Tìm kiếm câu hỏi thường gặp"
        returnKeyType="search"
        style={{ flex: 1, fontSize: 15, color: C.ink, paddingVertical: 12 }}
      />
      {value ? (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Xóa từ khóa" onPress={() => onChange('')} hitSlop={10}>
          <X size={18} color={C.muted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
