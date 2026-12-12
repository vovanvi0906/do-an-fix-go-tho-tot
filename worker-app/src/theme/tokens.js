// DESIGN-SYSTEM.md is the source of truth. Platform adapters retain legacy names.
export const lightSemanticColors = Object.freeze({
  brand: '#2563EB', brandPressed: '#1D4ED8', brandTint: '#EFF6FF',
  canvas: '#F8FAFC', surface: '#FFFFFF', text: '#0F172A',
  textSecondary: '#475569', textMuted: '#64748B', border: '#E2E8F0',
  controlBorder: '#64748B', disabledBg: '#F1F5F9', disabledText: '#64748B',
  success: '#15803D', successBg: '#F0FDF4', warning: '#B45309', warningBg: '#FFFBEB',
  danger: '#DC2626', dangerBg: '#FEF2F2', info: '#0369A1', infoBg: '#F0F9FF',
  onBrand: '#FFFFFF', focus: '#2563EB', scrim: 'rgba(15,23,42,0.48)',
});
// Preserve the existing dark preference. Dark pairings still require device validation.
export const darkSemanticColors = Object.freeze({
  brand: '#93C5FD', brandPressed: '#BFDBFE', brandTint: '#172B45',
  canvas: '#0B1019', surface: '#141D2B', text: '#F1F5F9',
  textSecondary: '#B2BFD0', textMuted: '#8E9FB6', border: '#273448',
  controlBorder: '#94A3B8', disabledBg: '#1E293B', disabledText: '#94A3B8',
  success: '#86EFAC', successBg: '#13352B', warning: '#FCD34D', warningBg: '#3A2B12',
  danger: '#FCA5A5', dangerBg: '#3D1D24', info: '#7DD3FC', infoBg: '#172E47',
  onBrand: '#0F172A', focus: '#93C5FD', scrim: 'rgba(2,6,23,0.78)',
});
export const spacing = Object.freeze({ none: 0, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, section: 24, xxl: 32, xxxl: 40, touch: 48, spacious: 64 });
export const radius = Object.freeze({ small: 4, control: 12, card: 16, compact: 8, pill: 999 });
export const motion = Object.freeze({ feedback: 120, transition: 200, sheet: 280 });
export const iconSize = Object.freeze({ small: 16, medium: 20, large: 24 });
export const breakpoints = Object.freeze({ narrow: 640, tablet: 768, desktop: 1024, wide: 1280 });
export const elevation = Object.freeze({ flat: { elevation: 0, shadowOpacity: 0 }, floating: { elevation: 2, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } } });
export const componentSize = Object.freeze({ button: 56, input: 56, touch: 48, border: 1, focus: 2 });
// Native system fallback supports Vietnamese and font scaling without blocking session restore.
export const typography = Object.freeze({
  display: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  section: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
});
