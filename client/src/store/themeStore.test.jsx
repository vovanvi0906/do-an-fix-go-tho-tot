import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from './themeStore';
import ThemeSelector from '../components/layout/ThemeSelector';
let media, listeners;
beforeEach(() => {
  localStorage.clear(); listeners = new Set();
  media = { matches: false, addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn) };
  vi.stubGlobal('matchMedia', vi.fn(() => media));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.documentElement.className = ''; });
const mount = () => render(<ThemeProvider><ThemeSelector /></ThemeProvider>);
const system = dark => act(() => { media.matches = dark; listeners.forEach(fn => fn({ matches: dark })); });
describe('admin appearance preference', () => {
  it('defaults to system and follows operating system changes immediately', () => {
    mount();
    expect(screen.getByLabelText('Chế độ giao diện').value).toBe('system');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('only light');
    system(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    system(false); expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('only light');
  });
  it('keeps explicit light mode when the operating system becomes dark and persists it', () => {
    mount(); fireEvent.change(screen.getByLabelText('Chế độ giao diện'), { target: { value: 'light' } });
    system(true);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('only light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('fixgo_theme')).toBe('light');
    cleanup(); mount(); expect(screen.getByLabelText('Chế độ giao diện').value).toBe('light');
  });
  it('restores dark preference and allows returning to system', () => {
    localStorage.setItem('fixgo_theme', 'dark'); mount();
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.change(screen.getByLabelText('Chế độ giao diện'), { target: { value: 'system' } });
    expect(document.documentElement.dataset.theme).toBe('light');
    system(true); expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('fixgo_theme')).toBe('system');
  });
  it('synchronizes other tabs and treats cleared or invalid preferences as system', () => {
    localStorage.setItem('fixgo_theme', 'invalid'); mount();
    expect(screen.getByLabelText('Chế độ giao diện').value).toBe('system');
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'fixgo_theme', newValue: 'dark' })));
    expect(document.documentElement.dataset.theme).toBe('dark');
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: null })));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('switches when storage is blocked and removes media listeners on unmount', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const view = mount();
    fireEvent.change(screen.getByLabelText('Chế độ giao diện'), { target: { value: 'dark' } });
    expect(document.documentElement.dataset.theme).toBe('dark');
    view.unmount(); expect(listeners.size).toBe(0);
  });
});
