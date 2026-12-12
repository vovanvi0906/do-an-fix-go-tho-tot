import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SystemSettingsPage from './SystemSettingsPage';
import { adminSettingsService } from '../services/adminSettings.service';

vi.mock('../services/adminSettings.service', () => ({
  adminSettingsService: {
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
  },
}));

describe('SystemSettingsPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    adminSettingsService.getSettings.mockResolvedValue({
      siteName: 'FixGo Live',
      supportEmail: 'help@fixgo.vn',
      supportHotline: '19001000',
      maxSearchRadiusKm: 12,
      defaultCommissionRate: 15,
      orderTimeoutSeconds: 60,
      workerMinimumBalance: 500000,
      autoMatching: true,
      notifyOnArrival: true,
      smsOtpEnabled: true,
      maintenanceMode: false,
      maintenanceMessage: '',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    adminSettingsService.updateSettings.mockResolvedValue({ success: true, settings: { updatedAt: '2026-12-02T10:00:00.000Z' } });
  });

  it('requires ConfirmDialog before saving real settings and never falls back to mocks on error', async () => {
    render(<MemoryRouter><SystemSettingsPage /></MemoryRouter>);

    expect(await screen.findByDisplayValue('FixGo Live')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Lưu cấu hình/i }));
    expect(await screen.findByText(/Xác nhận cập nhật cấu hình hệ thống/i)).toBeTruthy();

    const buttons = screen.getAllByRole('button', { name: /Lưu cấu hình/i });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => {
      expect(adminSettingsService.updateSettings).toHaveBeenCalledTimes(1);
    });
  });

  it('shows ErrorState when backend settings fetch fails instead of silent mock fallback', async () => {
    adminSettingsService.getSettings.mockRejectedValueOnce(new Error('DB Offline'));
    render(<MemoryRouter><SystemSettingsPage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
