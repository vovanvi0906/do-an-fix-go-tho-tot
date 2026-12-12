import React from 'react';
import EmptyState from '../feedback/EmptyState';

export default function TableEmpty({
  title = 'Chưa có dữ liệu',
  description = 'Không tìm thấy bản ghi nào phù hợp với điều kiện lọc.',
}) {
  return (
    <div className="p-6">
      <EmptyState title={title} description={description} />
    </div>
  );
}
