// Semantic colors shared by screens, navigation and native system chrome.
export const lightColors = Object.freeze({
  bg: '#F5F7F8', paper: '#FFFFFF', ink: '#172D32', muted: '#64786E',
  green: '#087F68', mint: '#E5F5EF', line: '#E0E7E3', navy: '#123D36',
  amber: '#98621C', warningBg: '#FFF3DE', error: '#C23E3E', errorBg: '#FDECEC',
  info: '#2563EB', infoBg: '#E8F0FF', input: '#F0F3F4', disabled: '#83938E',
  primary: '#087F68', onPrimary: '#FFFFFF', onHero: '#FFFFFF', heroMuted: '#B5D6CC',
  overlay: 'rgba(0, 0, 0, 0.6)', shadow: '#000000',
});
export const darkColors = Object.freeze({
  bg: '#0E1715', paper: '#17241F', ink: '#E5F0EA', muted: '#A0B5AA',
  green: '#71D4B1', mint: '#203E32', line: '#344B40', navy: '#183C30',
  amber: '#EDBD72', warningBg: '#3C3020', error: '#FF9D9D', errorBg: '#432729',
  info: '#A2C4FF', infoBg: '#20324B', input: '#203129', disabled: '#657B6E',
  primary: '#72D4B2', onPrimary: '#0C3023', onHero: '#F0FFF5', heroMuted: '#BCD9CA',
  overlay: 'rgba(0, 0, 0, 0.75)', shadow: '#000000',
});
export const THEME_PREFERENCES = ['light', 'dark', 'system'];
export function resolveTheme(preference, systemScheme) {
  return preference === 'dark' || (preference === 'system' && systemScheme === 'dark') ? 'dark' : 'light';
}
