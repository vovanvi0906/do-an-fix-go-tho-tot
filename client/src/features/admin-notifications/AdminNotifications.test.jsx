import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminNotificationsProvider } from './AdminNotificationsProvider';
import AdminNotificationBell from './AdminNotificationBell';
import Sidebar from '../../components/layout/Sidebar';
import { notificationService } from './notificationService';

const state = vi.hoisted(() => ({ handlers: {}, disconnect: vi.fn(), connect: vi.fn(), user: { id: 'admin-a', name: 'Admin' } }));
vi.mock('../../store/authStore', () => ({ useAuth: () => ({ user: state.user, logout: vi.fn() }) }));
vi.mock('../../hooks/useSidebarBadges', () => ({ useSidebarBadges: () => ({ badges: { workers: 2 } }) }));
vi.mock('./notificationService', () => ({ notificationService: { list: vi.fn(), read: vi.fn(), seen: vi.fn() } }));
vi.mock('socket.io-client', () => ({ io: () => ({ connected: true,
  on: (event, callback) => { state.handlers[event] = callback; }, disconnect: state.disconnect, connect: state.connect,
}) }));
let rows;
const item = (id, section, title) => ({ id, section, sequence: id, title, body: 'Mở chức năng để xem thay đổi.', href: '/admin/' + section, createdAt: '2026-12-10T12:00:00.000Z', read: false });
const response = (items = rows) => {
  const bySection = {};
  rows.filter(row => !row.read).forEach(row => { bySection[row.section] = (bySection[row.section] || 0) + 1; });
  return { items: items.map(row => ({ ...row })), bySection, unreadCount: rows.filter(row => !row.read).length,
    throughSequence: rows[0]?.sequence || '0', nextBefore: items[items.length - 1]?.sequence || null, hasMore: false };
};
function Location() { return <p data-testid="location">{useLocation().pathname}</p>; }
function App() { return <MemoryRouter initialEntries={['/admin/dashboard']}><AdminNotificationsProvider>
  <Sidebar isSidebarOpen={false} setIsSidebarOpen={() => {}} /><AdminNotificationBell /><Location />
</AdminNotificationsProvider></MemoryRouter>; }
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear(); state.handlers = {};
  rows = [item('2', 'workers', 'Hồ sơ thợ có cập nhật'), item('1', 'orders', 'Có đơn hàng mới')];
  notificationService.list.mockImplementation(async () => response());
  notificationService.read.mockImplementation(async id => { rows = rows.map(row => row.id === id ? { ...row, read: true } : row); });
  notificationService.seen.mockImplementation(async (through, section) => { rows = rows.map(row => BigInt(row.sequence) <= BigInt(through) && (!section || row.section === section) ? { ...row, read: true } : row); });
});
afterEach(cleanup);
it('shows unread dots for the affected management items and clears only the section that is opened', async () => {
  render(<App />);
  await screen.findByLabelText('Quản lý đơn hàng có thay đổi chưa xem');
  expect(screen.getByLabelText('Đối tác thợ có thay đổi chưa xem')).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: /^Quản lý đơn hàng/ }));
  await waitFor(() => expect(notificationService.seen).toHaveBeenCalledWith('2', 'orders'));
  await waitFor(() => expect(screen.queryByLabelText('Quản lý đơn hàng có thay đổi chưa xem')).toBeNull());
  expect(screen.getByLabelText('Đối tác thợ có thay đổi chưa xem')).toBeTruthy();
  expect(screen.getByTestId('location').textContent).toBe('/admin/orders');
});
it('opens the inbox and marks all displayed/current notifications read only on request', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Thông báo quản trị, 2 chưa đọc' }));
  await screen.findByText('Có đơn hàng mới');
  fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }));
  await waitFor(() => expect(notificationService.seen).toHaveBeenCalledWith('2', undefined));
  await screen.findByRole('button', { name: 'Thông báo quản trị, 0 chưa đọc' });
  expect(screen.queryByLabelText('Đối tác thợ có thay đổi chưa xem')).toBeNull();
});
it('refreshes unread state from a realtime signal and disconnects on unmount', async () => {
  const ui = render(<App />);
  await screen.findByLabelText('Quản lý đơn hàng có thay đổi chưa xem');
  rows.unshift(item('3', 'services', 'Dịch vụ có cập nhật'));
  act(() => state.handlers['admin:changes']({ throughSequence: '3' }));
  await screen.findByLabelText('Quản lý dịch vụ có thay đổi chưa xem');
  expect(screen.getByRole('button', { name: 'Thông báo quản trị, 3 chưa đọc' })).toBeTruthy();
  ui.unmount(); expect(state.disconnect).toHaveBeenCalled();
});
it('keeps unread dots when marking fails and shows a retryable error in the inbox', async () => {
  notificationService.seen.mockRejectedValue(new Error('offline'));
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Thông báo quản trị, 2 chưa đọc' }));
  fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }));
  await screen.findByRole('alert');
  expect(screen.getByLabelText('Quản lý đơn hàng có thay đổi chưa xem')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Thông báo quản trị, 2 chưa đọc' })).toBeTruthy();
});
it('opens the relevant management page when a notification is selected', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Thông báo quản trị, 2 chưa đọc' }));
  fireEvent.click(await screen.findByRole('button', { name: /Có đơn hàng mới/ }));
  await waitFor(() => expect(notificationService.read).toHaveBeenCalledWith('1'));
  expect(screen.getByTestId('location').textContent).toBe('/admin/orders');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('keeps a fresh change unread while the same management page remains open', async () => {
  render(<App />);
  await screen.findByLabelText('Quản lý đơn hàng có thay đổi chưa xem');
  fireEvent.click(screen.getByRole('link', { name: /^Quản lý đơn hàng/ }));
  await waitFor(() => expect(screen.queryByLabelText('Quản lý đơn hàng có thay đổi chưa xem')).toBeNull());
  rows.unshift(item('3', 'orders', 'Đơn hàng vừa thay đổi'));
  act(() => state.handlers['admin:changes']({ throughSequence: '3' }));
  await screen.findByLabelText('Quản lý đơn hàng có thay đổi chưa xem');
  expect(notificationService.seen.mock.calls.every(call => call[0] !== '3')).toBe(true);
});
it('loads an older page without duplicating notification rows', async () => {
  rows.unshift(item('3', 'services', 'Dịch vụ có cập nhật'));
  notificationService.list.mockImplementation(async params => {
    const page = params?.before ? rows.filter(row => BigInt(row.sequence) < BigInt(params.before)) : rows.slice(0, 2);
    return { ...response(page), hasMore: !params?.before };
  });
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Thông báo quản trị, 3 chưa đọc' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Xem thêm thông báo' }));
  await screen.findByText('Có đơn hàng mới');
  expect(screen.getAllByText('Dịch vụ có cập nhật')).toHaveLength(1);
  expect(notificationService.list).toHaveBeenCalledWith({ before: '2' });
});
