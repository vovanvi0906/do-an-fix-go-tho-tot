import { apiClient } from '../../services/api/client';

function cleanParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') out[k] = v;
  });
  return out;
}

export const financeService = {
  getPayments: async (params) => (await apiClient.get('/admin/finance/payments', { params: cleanParams(params) })).data,
  getLedger: async (params) => (await apiClient.get('/admin/finance/ledger', { params: cleanParams(params) })).data,
  getReconciliation: async () => (await apiClient.get('/admin/finance/reconciliation')).data,
  getCommissionSummary: async () => (await apiClient.get('/admin/commissions/summary')).data,
};

export default financeService;
