import React from 'react';
import { FeedbackState } from '../../../components/feedback';
interface EmptyStateProps { title: string; description: string; actionText?: string; onAction?: () => void; }
export default function EmptyState({ title, description, actionText = 'Tải lại', onAction }: EmptyStateProps) {
  return <FeedbackState title={title} description={description} actionText={actionText} onAction={onAction} />;
}
