import { lightSemanticColors, darkSemanticColors } from './tokens';

const adaptColors = c => Object.freeze({
  ...c,
  bg: c.canvas, paper: c.surface, ink: c.text, muted: c.textSecondary,
  green: c.brand, mint: c.brandTint, line: c.border, navy: c.brandPressed,
  amber: c.warning, error: c.danger, errorBg: c.dangerBg,
  input: c.surface, disabled: c.disabledText, primary: c.brand, onPrimary: c.onBrand,
  onHero: c.onBrand, heroMuted: c.onBrand, overlay: c.scrim, shadow: c.text,
});
export const lightColors = adaptColors(lightSemanticColors);
export const darkColors = adaptColors(darkSemanticColors);
export const THEME_PREFERENCES = ['light', 'dark', 'system'];
export function resolveTheme(preference, systemScheme) {
  return preference === 'dark' || (preference === 'system' && systemScheme === 'dark') ? 'dark' : 'light';
}
