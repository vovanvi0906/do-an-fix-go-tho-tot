import React from 'react';
import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { render, screen, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WorkersManagementPage from '../../workers/pages/WorkersManagementPage';
import WorkerDetailModal from '../../workers/components/WorkerDetailModal';
import { workerServiceRequestsService as api } from '../services/workerServiceRequests.service';
import { socketService } from '../../../services/socket/socketService';

vi.mock('../../workers/services/workersAdminService', () => ({ workersAdminService: { getWorkers: vi.fn(async () => ({ data: [], pagination: { page: 1, totalPages: 1, total: 0 } })) } }));
vi.mock('../../workers/components/FaceReviewPanel', () => ({ default: () => null }));
vi.mock('../services/workerServiceRequests.service', () => ({ workerServiceRequestsService: { list: vi.fn() } }));
vi.mock('../../../services/socket/socketService', () => ({ socketService: { connect: vi.fn(), joinAdminRoom: vi.fn(), on: vi.fn(), off: vi.fn() } }));
beforeEach(() => { vi.clearAllMocks(); api.list.mockResolvedValue({ stats: { PENDING: 2 } }); });
afterEach(cleanup);

it('links the worker management screen to review with a live pending count', async () => {
  render(<MemoryRouter><WorkersManagementPage /></MemoryRouter>);
  const link = await screen.findByRole('link', { name: /Duyệt dịch vụ.*2 chờ duyệt/ });
  expect(link.getAttribute('href')).toBe('/admin/worker-services');
  expect(api.list).toHaveBeenCalledWith({ status: 'PENDING', limit: 1 });
  const handler = socketService.on.mock.calls.find(([event]) => event === 'worker-service:updated')[1];
  api.list.mockResolvedValue({ stats: { PENDING: 3 } });
  await act(async () => handler());
  await waitFor(() => expect(screen.getByRole('link', { name: /3 chờ duyệt/ })).toBeTruthy());
});

it('opens the approved partner’s service requests from their profile', () => {
  render(<MemoryRouter><WorkerDetailModal isOpen onClose={vi.fn()} worker={{ id: 'worker-1', fullName: 'Thợ A', approvalStatus: 'APPROVED', workerServices: [] }} /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Duyệt dịch vụ đăng ký của thợ' }).getAttribute('href')).toBe('/admin/worker-services?workerId=worker-1');
});
