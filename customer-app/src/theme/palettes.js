import { lightSemanticColors, darkSemanticColors } from './tokens';

const adaptColors = c => Object.freeze({
  ...c,
  primary: c.brand, onPrimary: c.onBrand, primaryBright: c.brand,
  primaryDeep: c.brandPressed, primaryLight: c.brandTint,
  bg: c.canvas, surfaceMuted: c.disabledBg, divider: c.border,
  textDark: c.text, textBody: c.textSecondary, textSub: c.textSecondary,
  emerald: c.success, emeraldLight: c.successBg, amber: c.warning, amberLight: c.warningBg,
  indigo: c.info, indigoLight: c.infoBg, teal: c.info, tealLight: c.infoBg,
  dangerLight: c.dangerBg, dangerBorder: c.danger, overlay: c.scrim,
  heroGradient: [c.brandPressed, c.brandPressed, c.brandPressed],
  homeGradient: [c.brand, c.brand], tabBg: c.surface, tabBorder: c.border, inputBg: c.surface,
});
export const lightColors = adaptColors(lightSemanticColors);
export const darkColors = adaptColors(darkSemanticColors);
export const THEME_PREFERENCES = ['light', 'dark', 'system'];
export function resolveTheme(preference, systemScheme) {
  return preference === 'dark' || (preference === 'system' && systemScheme === 'dark') ? 'dark' : 'light';
}
