import React from 'react';
import { SearchField } from '../../../components/ui/SearchField';

export function SupportSearchInput({ value, onChange }) {
  return <SearchField nativeID="input-help-search" value={value} onChange={onChange}
    accessibilityLabel="Tìm kiếm câu hỏi thường gặp" placeholder="Tìm kiếm vấn đề hỗ trợ…" />;
}
