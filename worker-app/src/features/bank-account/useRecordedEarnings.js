import { useCallback, useMemo } from "react";
import { apiClient } from "../../services/api/apiClient";
import { useAuth } from "../auth";
import { useOrderRecovery } from "../orders/hooks/useOrderRecovery";
export function earningsRange(period, now = new Date()) {
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  if (period === "WEEK")
    from.setDate(from.getDate() - ((from.getDay() || 7) - 1));
  if (period === "MONTH") from.setDate(1);
  const to = new Date(now);
  to.setHours(0, 0, 0, 0);
  to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}
export function useRecordedEarnings(period, page) {
  const { user } = useAuth();
  const day = new Date().toDateString();
  const range = useMemo(() => earningsRange(period), [period, day]);
  const load = useCallback(async () => {
    const response = await apiClient.get("/workers/me/earnings", {
      params: { ...range, page },
    });
    if (
      response?.success !== true ||
      !response.data?.summary ||
      !Array.isArray(response.data.data)
    )
      throw new Error("Chưa đọc được thu nhập đã ghi nhận.");
    return response.data;
  }, [range, page]);
  return useOrderRecovery(load, user?.id);
}
