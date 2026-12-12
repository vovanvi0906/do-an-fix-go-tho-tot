import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';
import { ThemeProvider } from '../../../store/themeStore';

const login = vi.hoisted(() => vi.fn());
vi.mock('../../../store/authStore', () => ({
  useAuth: () => ({ login, setUser: vi.fn(), isAuthenticated: false, role: null }),
}));
beforeEach(() => { cleanup(); login.mockReset(); });

it('keeps credentials and a persistent inline error after dismissing the transient notification', async () => {
  login.mockRejectedValue({ response: { status: 401 } });
  render(<ThemeProvider><MemoryRouter><LoginPage /></MemoryRouter></ThemeProvider>);
  fireEvent.change(screen.getByLabelText('Email hoặc tên đăng nhập'), { target: { value: 'admin@example.com' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'Password123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  await waitFor(() => expect(screen.getAllByText('Tài khoản hoặc mật khẩu không chính xác.')).toHaveLength(2));
  fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
  expect(screen.getByRole('alert').id).toBe('login-form-error');
  expect(screen.getByLabelText('Email hoặc tên đăng nhập').value).toBe('admin@example.com');
  expect(screen.getByLabelText('Mật khẩu').value).toBe('Password123!');
});

it('exposes the password toggle to keyboard users and locks submission while pending', async () => {
  login.mockReturnValue(new Promise(() => {}));
  render(<ThemeProvider><MemoryRouter><LoginPage /></MemoryRouter></ThemeProvider>);
  const toggle = screen.getByRole('button', { name: 'Hiện mật khẩu' });
  expect(toggle.tabIndex).toBe(0);
  fireEvent.click(toggle);
  expect(screen.getByLabelText('Mật khẩu').type).toBe('text');
  fireEvent.change(screen.getByLabelText('Email hoặc tên đăng nhập'), { target: { value: 'admin@example.com' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'Password123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  await waitFor(() => expect(screen.getByRole('button', { name: /Đang đăng nhập/ }).disabled).toBe(true));
  expect(screen.getByLabelText('Email hoặc tên đăng nhập').disabled).toBe(true);
  expect(login).toHaveBeenCalledTimes(1);
});
