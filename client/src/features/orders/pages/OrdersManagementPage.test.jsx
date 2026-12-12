import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrdersManagementPage from './OrdersManagementPage';
import { adminOrdersService } from '../services/adminOrders.service';

vi.mock('../services/adminOrders.service', () => ({
  adminOrdersService: {
    getOrders: vi.fn(),
    getOrderById: vi.fn(),
    updateOrderStatus: vi.fn(),
    cancelOrder: vi.fn(),
  },
}));

vi.mock('../../services/services/adminCategories.service', () => ({
  adminCategoriesService: { getCategories: vi.fn().mockResolvedValue([]) },
}));

vi.mock('../../../services/socket/socketService', () => ({
  socketService: { connect: vi.fn(), joinAdminRoom: vi.fn(), on: vi.fn(), off: vi.fn() },
}));

describe('OrdersManagementPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    adminOrdersService.getOrders.mockResolvedValue({
      data: [
        {
          id: 'ord_12345678',
          status: 'AWAITING_PAYMENT',
          estimatedPrice: 500000,
          finalPrice: 600000,
          service: { name: 'Sửa tủ lạnh' },
          customer: { name: 'Trần Khách' },
          worker: { fullName: 'Nguyễn Thợ' },
          createdAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });
    adminOrdersService.getOrderById.mockResolvedValue({
      id: 'ord_12345678',
      status: 'AWAITING_PAYMENT',
      estimatedPrice: 500000,
      finalPrice: 600000,
      additionalFee: 100000,
      service: { name: 'Sửa tủ lạnh' },
      customer: { name: 'Trần Khách', phone: '0901112222' },
      worker: { fullName: 'Nguyễn Thợ' },
      payment: { method: 'CASH', status: 'PENDING', amount: 600000 },
      images: [],
      statusHistory: [],
      supportTickets: [],
    });
  });

  it('shows finalPrice, payment info and constrains status transitions to FSM rules', async () => {
    render(
      <MemoryRouter>
        <OrdersManagementPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Sửa tủ lạnh/i)).toBeTruthy();
    expect(screen.getByText(/600\.000/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Chi tiết/i }));
    expect(await screen.findByText(/Chuyển trạng thái theo FSM Backend/i)).toBeTruthy();
    expect(screen.queryByRole('option', { name: /IN_PROGRESS/ })).toBeNull();
  });
});
