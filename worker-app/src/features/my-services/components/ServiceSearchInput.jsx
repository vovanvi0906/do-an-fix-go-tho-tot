import React from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useWorkerUI } from '../../workbench/WorkerUI';

export function ServiceSearchInput({ value, onChange }) {
  const { C } = useWorkerUI();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
      <Search size={18} color={C.muted} />
      <TextInput nativeID="input-service-search" value={value} onChangeText={onChange} placeholder="Tìm danh mục, đối tượng, dịch vụ…"
        placeholderTextColor={C.muted} accessibilityLabel="Tìm kiếm dịch vụ" style={{ flex: 1, fontSize: 15, color: C.ink, paddingVertical: 10 }} />
      {value ? <TouchableOpacity accessibilityLabel="Xóa từ khóa" onPress={() => onChange('')} hitSlop={10}><X size={18} color={C.muted} /></TouchableOpacity> : null}
    </View>
  );
}
