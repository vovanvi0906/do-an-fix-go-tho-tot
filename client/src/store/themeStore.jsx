import React, { createContext, useContext, useState, useEffect, useLayoutEffect, useRef } from 'react';

const ThemeContext = createContext(null);
const key = 'fixgo_theme';
const valid = value => ['light', 'dark', 'system'].includes(value);
const savedPreference = () => {
  try { const saved = localStorage.getItem(key); return valid(saved) ? saved : 'system'; }
  catch { return 'system'; }
};

export function ThemeProvider({ children }) {
  const [theme, updateTheme] = useState(savedPreference);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
  const previousTheme = useRef(resolvedTheme);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const change = event => setSystemDark(event.matches);
    setSystemDark(media.matches);
    if (media.addEventListener) media.addEventListener('change', change);
    else media.addListener(change);
    return () => {
      if (media.removeEventListener) media.removeEventListener('change', change);
      else media.removeListener(change);
    };
  }, []);

  useEffect(() => {
    const sync = event => {
      if (event.key === key || event.key === null) updateTheme(valid(event.newValue) ? event.newValue : 'system');
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    let timer;
    const changed = previousTheme.current !== resolvedTheme;
    previousTheme.current = resolvedTheme;
    if (changed && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-transition');
      timer = window.setTimeout(() => root.classList.remove('theme-transition'), 240);
    }
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.dataset.theme = resolvedTheme;
    // Prevent Chromium auto-darkening from recoloring the explicit light palette.
    root.style.colorScheme = resolvedTheme === 'light' ? 'only light' : 'dark';
    return () => {
      window.clearTimeout(timer);
      root.classList.remove('theme-transition');
    };
  }, [resolvedTheme]);

  const setTheme = value => {
    if (!valid(value)) return;
    updateTheme(value);
    try { localStorage.setItem(key, value); } catch { /* Keep the preference for this session. */ }
  };

  return <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, isDark: resolvedTheme === 'dark',
    toggleTheme: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark') }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
export default ThemeContext;
