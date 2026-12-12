import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from './DashboardPage';
import { dashboardService } from '../services/dashboard.service';

vi.mock('../services/dashboard.service', () => ({
  dashboardService: {
    getOverview: vi.fn(),
    getActivities: vi.fn(),
    getServiceDistribution: vi.fn(),
  },
}));

vi.mock('../../../services/socket/socketService', () => ({
  socketService: { connect: vi.fn(), joinAdminRoom: vi.fn(), on: vi.fn(), off: vi.fn() },
}));

describe('DashboardPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    dashboardService.getOverview.mockResolvedValue({
      totalUsers: 24,
      totalCustomers: 16,
      totalWorkers: 6,
      onlineWorkers: 3,
      busyWorkers: 1,
      todayOrders: 2,
      totalOrders: 14,
      completedOrders: 10,
      cancelledOrders: 1,
      activeOrders: 3,
      awaitingPaymentOrders: 1,
      totalGmv: 2500000,
      totalCommission: 375000,
      pendingQueues: { workers: 1, 'worker-services': 0, 'face-reviews': 1, payments: 2, disputes: 0, support: 0, feedback: 0 },
      growth: { orders: null },
    });
    dashboardService.getActivities.mockResolvedValue([]);
    dashboardService.getServiceDistribution.mockResolvedValue({ distribution: [], totalOrders: 14 });
  });

  it('renders GMV separately from platform commission and pending queue badges', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Tổng quan hệ thống FixGo/i)).toBeTruthy();
    expect(await screen.findByText(/2\.500\.000/)).toBeTruthy();
    expect(screen.getByText(/375\.000/)).toBeTruthy();
    expect(screen.getByText(/Hàng đợi Admin cần xử lý/i)).toBeTruthy();
  });
});
