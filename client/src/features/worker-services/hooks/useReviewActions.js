import { useCallback, useState } from 'react';
import { workerServiceRequestsService as api, errorMessage } from '../services/workerServiceRequests.service';

// Each call sends the version the admin saw; conflicts surface as messages and trigger a reload.
export function useReviewActions(onDone) {
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);
  const run = useCallback(async (key, action, success) => {
    setBusyId(key);
    setNotice(null);
    try {
      const res = await action();
      setNotice({ type: 'success', message: success(res) });
      return true;
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
      return false;
    } finally {
      setBusyId(null);
      onDone?.();
    }
  }, [onDone]);
  const approve = (row) => run(row.id, () => api.approve(row.id, row.version), () => `Đã duyệt "${row.serviceName}".`);
  const reject = (row, reason) => run(row.id, () => api.reject(row.id, reason, row.version), () => `Đã từ chối "${row.serviceName}".`);
  const bulkApprove = (ids) => run('bulk', () => api.bulkApprove(ids), (res) =>
    `Đã duyệt ${res.approved}/${ids.length} yêu cầu${res.results.some((r) => !r.ok) ? ' (một số yêu cầu không hợp lệ)' : ''}.`);
  return { busyId, notice, setNotice, approve, reject, bulkApprove };
}
