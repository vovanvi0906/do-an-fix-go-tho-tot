import type { ReactNode } from 'react';
export interface FeedbackStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  error?: boolean;
  nativeID?: string;
}
export function FeedbackState(props: FeedbackStateProps): ReactNode;
