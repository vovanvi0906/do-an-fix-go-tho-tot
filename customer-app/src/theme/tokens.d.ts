import type { TextStyle } from 'react-native';
type ColorName = 'brand' | 'brandPressed' | 'brandTint' | 'canvas' | 'surface' | 'text'
  | 'textSecondary' | 'textMuted' | 'border' | 'controlBorder' | 'disabledBg' | 'disabledText'
  | 'success' | 'successBg' | 'warning' | 'warningBg' | 'danger' | 'dangerBg' | 'info' | 'infoBg'
  | 'onBrand' | 'focus' | 'scrim';
export const lightSemanticColors: Readonly<Record<ColorName, string>>;
export const darkSemanticColors: Readonly<Record<ColorName, string>>;
export const spacing: Readonly<Record<'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'section' | 'xxl' | 'xxxl' | 'touch' | 'spacious', number>>;
export const radius: Readonly<Record<'small' | 'control' | 'card' | 'compact' | 'pill', number>>;
export const motion: Readonly<Record<'feedback' | 'transition' | 'sheet', number>>;
export const iconSize: Readonly<Record<'small' | 'medium' | 'large', number>>;
export const breakpoints: Readonly<Record<'narrow' | 'tablet' | 'desktop' | 'wide', number>>;
export const elevation: Readonly<Record<'flat' | 'floating', { elevation: number; shadowOpacity: number; shadowRadius?: number; shadowOffset?: { width: number; height: number } }>>;
export const componentSize: Readonly<Record<'button' | 'input' | 'touch' | 'border' | 'focus', number>>;
export const typography: Readonly<Record<'display' | 'title' | 'section' | 'body' | 'label' | 'caption', TextStyle>>;
