import React from 'react';
import { SearchField } from '../../../components/ui/SearchField';

export function ServiceSearchInput({ value, onChange }) {
  return <SearchField nativeID="input-service-search" value={value} onChange={onChange}
    accessibilityLabel="Tìm kiếm dịch vụ" placeholder="Tìm danh mục, đối tượng, dịch vụ…" />;
}
