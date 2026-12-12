import React from 'react';
import Skeleton from '../ui/Skeleton';

export default function Loading({ rows = 5, className = '' }) {
  return (
    <div className={`space-y-2.5 p-4 ${className}`} aria-label="Đang tải dữ liệu">
      {Array.from({ length: rows }).map((_, idx) => (
        <Skeleton key={idx} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  );
}
