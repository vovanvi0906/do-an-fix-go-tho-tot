import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../store/themeStore';

export default function ThemeSelector() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const Icon = theme === 'system' ? Monitor : theme === 'dark' ? Moon : Sun;
  return <label className="relative inline-flex items-center rounded-xl border border-border bg-surface text-text shadow-xs" title={`Giao diện ${resolvedTheme === 'dark' ? 'tối' : 'sáng'}`}>
    <Icon key={theme} aria-hidden="true" className="theme-selector-icon pointer-events-none absolute left-2.5 h-4 w-4 text-text-secondary" />
    <select aria-label="Chế độ giao diện" value={theme} onChange={event => setTheme(event.target.value)}
      className="min-h-9 cursor-pointer rounded-xl bg-surface py-1.5 pl-8 pr-2 text-xs font-medium text-text focus-visible:outline-focus">
      <option value="light" className="bg-surface text-text">Sáng</option>
      <option value="dark" className="bg-surface text-text">Tối</option>
      <option value="system" className="bg-surface text-text">Hệ thống</option>
    </select>
  </label>;
}
