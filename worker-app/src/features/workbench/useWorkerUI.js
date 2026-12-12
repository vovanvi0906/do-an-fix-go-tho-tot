import { useMemo } from 'react';
import { useAppTheme } from '../../theme';
import { lightColors } from '../../theme/palettes';
import { createStyles } from './workbenchStyles';
export const C = lightColors;
export const u = createStyles(C);
export function useWorkerUI() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return { C: colors, u: styles };
}
