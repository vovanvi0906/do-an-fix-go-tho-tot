import type { ReactNode } from 'react';
import type { PressableProps } from 'react-native';
export interface ButtonProps extends PressableProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger';
  secondary?: boolean;
  loading?: boolean;
  shimmer?: boolean;
  active?: boolean;
}
export function Button(props: ButtonProps): ReactNode;
