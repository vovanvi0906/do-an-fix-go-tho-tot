// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { radius, spacing, typography } from '../../../src/theme/tokens';
import { JobDatePicker } from '../../../src/features/workbench/JobDatePicker';
import { DATE_FILTERS, jobDateRange, jobDay } from '../../../src/features/workbench/jobDates';
import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, View, Text, TouchableOpacity } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Briefcase, ArrowLeft, ArrowRight } from "lucide-react-native";
import { Page, Heading, Card, Empty, OrderRow, LoadingCards, Button, useWorkerUI } from "../../../src/features/workbench/WorkerUI";
import { useWorkerOrders } from "../../../src/features/workbench/useWorkerOrders";
import { apiClient } from "../../../src/services/api/apiClient";
import { getOrderFsmMeta } from "../../../src/utils/orderFsm";

const FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "ACTIVE", label: "Đang xử lý" },
  { key: "COMPLETED", label: "Hoàn thành", apiStatus: "COMPLETED" },
  { key: "CANCELLED", label: "Đã hủy", apiStatus: "CANCELLED" },
];

const EMPTY_BY_FILTER = {
  ALL: ["Chưa có công việc", "Công việc bạn nhận sẽ xuất hiện tại đây."],
  ACTIVE: ["Không có công việc đang xử lý", "Bạn chưa có công việc cần thực hiện."],
  COMPLETED: ["Chưa có công việc hoàn thành", "Các công việc đã hoàn thành sẽ xuất hiện tại đây."],
  CANCELLED: ["Không có công việc bị hủy", "Các công việc bị hủy sẽ xuất hiện tại đây."],
};

export default function WorkerJobsScreen() {
  const { C, u } = useWorkerUI();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [customDay, setCustomDay] = useState(null);
  const [customRange, setCustomRange] = useState({});
  const dateRange = dateFilter === "CUSTOM" ? customRange : jobDateRange(dateFilter);
  const [profile, setProfile] = useState(null);
  const activeFilter = FILTERS.find((f) => f.key === filter) || FILTERS[0];
  const { data, loading, error, reload } = useWorkerOrders({
    page,
    ...dateRange,
    status: activeFilter.apiStatus,
  });

  useFocusEffect(
    useCallback(() => {
      reload();
      apiClient.get("/workers/me").then((res) => setProfile(res || null)).catch(() => {});
    }, [reload]),
  );

  const visibleOrders = useMemo(() => {
    const list = [...(data?.data || [])].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    if (filter === "ACTIVE") {
      return list.filter((o) => getOrderFsmMeta(o.status).group === "active");
    }
    return list;
  }, [data, filter]);

  const [emptyTitle, emptyDesc] = EMPTY_BY_FILTER[filter] || EMPTY_BY_FILTER.ALL;

  return (
    <Page nativeID="worker-jobs-screen" refreshing={loading} onRefresh={reload}>
      <Heading title="Công việc" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((item) => {
          const selected = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setFilter(item.key);
                setPage(1);
              }}
              style={{
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                borderRadius: radius.control,
                backgroundColor: selected ? C.navy : C.paper,
                borderWidth: 1,
                borderColor: selected ? C.navy : C.line,
              }}
            >
              <Text style={{ fontSize: typography.caption.fontSize, fontWeight: "600", color: selected ? C.onHero : C.muted }}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {DATE_FILTERS.map(item => (
          <TouchableOpacity key={item.key} accessibilityRole="button" accessibilityState={{ selected: dateFilter === item.key }}
            onPress={() => { setDateFilter(item.key); setPage(1); }}
            style={{ padding: spacing.sm, borderRadius: radius.control, backgroundColor: dateFilter === item.key ? C.mint : C.paper, borderWidth: 1, borderColor: C.line }}>
            <Text style={{ color: C.ink }}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <JobDatePicker selected={dateFilter === "CUSTOM" ? customDay : null} onSelect={date => {
        setCustomDay(date);
        setCustomRange(jobDateRange("TODAY", date));
        setDateFilter("CUSTOM");
        setPage(1);
      }} />
      <Text style={u.body}>Theo ngày tạo · Mới nhất trước</Text>

      {profile && profile.isOnline === false ? (
        <Card style={{ backgroundColor: C.mint, borderWidth: 0, gap: spacing.sm }}>
          <Text style={u.rowTitle}>Bạn đang tắt nhận đơn</Text>
          <Text style={u.body}>Bật nhận đơn tại Trang chủ để nhận công việc mới.</Text>
          <Button secondary onPress={() => router.navigate("/(worker)/(tabs)")}>
            Về trang chủ
          </Button>
        </Card>
      ) : null}

      {loading ? (
        <LoadingCards />
      ) : error ? (
        <Empty title="Chưa tải được công việc" description={error} action="Thử lại" onPress={reload} />
      ) : visibleOrders.length ? (
        <>
          <Text style={u.eyebrow}>{visibleOrders.length} CÔNG VIỆC</Text>
          {visibleOrders.map((order, index) => {
            const meta = getOrderFsmMeta(order.status);
            return (
              <View key={order.id} style={{ gap: spacing.xs }}>
                {(index === 0 || jobDay(visibleOrders[index - 1]) !== jobDay(order)) && <Text style={[u.eyebrow, { marginBottom: spacing.sm }]}>Ngày {jobDay(order)}</Text>}
                <OrderRow
                  order={order}
                  showJobDetails
                  onPress={() => router.push(`/(worker)/job/${order.id}`)}
                />
                <TouchableOpacity
                  onPress={() => router.push(`/(worker)/job/${order.id}`)}
                  style={{
                    alignSelf: "flex-end",
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs,
                    borderRadius: radius.control,
                    backgroundColor: meta.bg,
                  }}
                >
                  <Text style={{ fontSize: typography.caption.fontSize, fontWeight: "700", color: meta.color }}>
                    {meta.label} · {meta.actionLabel} →
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      ) : (
        <Empty icon={Briefcase} title={emptyTitle} description={dateFilter === "ALL" ? emptyDesc : "Không có công việc phù hợp với ngày và trạng thái đã chọn."} />
      )}

      {data?.pagination?.totalPages > 1 ? (
        <View style={[u.heading, { justifyContent: "center", gap: spacing.xl }]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Trang trước"
            disabled={page === 1}
            onPress={() => setPage((p) => p - 1)}
            style={{ padding: spacing.md, opacity: page === 1 ? 0.3 : 1 }}
          >
            <ArrowLeft color={C.green} size={20} />
          </TouchableOpacity>
          <Text style={u.body}>
            {page} / {data.pagination.totalPages}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Trang sau"
            disabled={page >= data.pagination.totalPages}
            onPress={() => setPage((p) => p + 1)}
            style={{ padding: spacing.md, opacity: page >= data.pagination.totalPages ? 0.3 : 1 }}
          >
            <ArrowRight color={C.green} size={20} />
          </TouchableOpacity>
        </View>
      ) : null}
    </Page>
  );
}
