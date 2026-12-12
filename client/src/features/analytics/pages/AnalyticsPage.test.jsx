import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AnalyticsPage from './AnalyticsPage';
import { analyticsService } from '../services/analytics.service';

vi.mock('../services/analytics.service', () => ({
  analyticsService: {
    getOverview: vi.fn(),
    getRevenue: vi.fn(),
    getServicesDistribution: vi.fn(),
    getTopWorkers: vi.fn(),
    exportReport: vi.fn(),
  },
}));

describe('AnalyticsPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    analyticsService.getOverview.mockResolvedValue({
      totalGmv: 1200000,
      totalCommission: 180000,
      totalRevenue: 180000,
      avgOrderValue: 300000,
      paymentSuccessRate: 80,
      totalOrders: 5,
      completedOrders: 4,
      cancelledOrders: 1,
      disputedOrders: 0,
      avgProcessingMinutes: 42,
      completionRate: 80,
      activeWorkers: 2,
      totalWorkers: 6,
      revenueGrowth: null,
      gmvGrowth: null,
      ordersGrowth: null,
      supportSummary: { tickets: 1, disputes: 0, feedbacks: 2 },
    });
    analyticsService.getRevenue.mockResolvedValue({
      points: [{ label: '01/12', revenue: 180000, gmv: 1200000, orders: 4 }],
      totalRevenue: 180000,
      totalOrders: 4,
    });
    analyticsService.getServicesDistribution.mockResolvedValue([]);
    analyticsService.getTopWorkers.mockResolvedValue([]);
  });

  it('renders GMV separately from Commission without hardcoded fake growth badges', async () => {
    render(<AnalyticsPage />);

    expect(await screen.findByText(/Báo cáo & Thống kê vận hành/i)).toBeTruthy();
    expect(await screen.findByText(/1\.200\.000/)).toBeTruthy();
    expect(screen.getAllByText(/180\.000/).length).toBeGreaterThan(0);
    expect(screen.queryByText('+28.4%')).toBeNull();
    expect(screen.queryByText('+15.8%')).toBeNull();
  });
});
