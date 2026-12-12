import React from 'react';
import { FeedbackState } from '../../../components/feedback';
interface ErrorStateProps { message?: string; onRetry: () => void; }
export default function ErrorState({ message = 'Không thể tải dữ liệu. Kiểm tra kết nối rồi thử lại.', onRetry }: ErrorStateProps) {
  return <FeedbackState error title="Chưa tải được dữ liệu" description={message} actionText="Thử lại" onAction={onRetry} />;
}
