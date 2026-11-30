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
  const [profile, setProfile] = useState(null);
  const activeFilter = FILTERS.find((f) => f.key === filter) || FILTERS[0];
  const { data, loading, error, reload } = useWorkerOrders({
    page,
    status: activeFilter.apiStatus,
  });

  useFocusEffect(
    useCallback(() => {
      reload();
      apiClient.get("/workers/me").then((res) => setProfile(res || null)).catch(() => {});
    }, [reload]),
  );

  const visibleOrders = useMemo(() => {
    const list = data?.data || [];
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
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: selected ? C.navy : C.paper,
                borderWidth: 1,
                borderColor: selected ? C.navy : C.line,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: selected ? C.onHero : C.muted }}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {profile && profile.isOnline === false ? (
        <Card style={{ backgroundColor: C.mint, borderWidth: 0, gap: 8 }}>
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
          {visibleOrders.map((order) => {
            const meta = getOrderFsmMeta(order.status);
            return (
              <View key={order.id} style={{ gap: 4 }}>
                <OrderRow
                  order={order}
                  onPress={() => router.push(`/(worker)/job/${order.id}`)}
                />
                <TouchableOpacity
                  onPress={() => router.push(`/(worker)/job/${order.id}`)}
                  style={{
                    alignSelf: "flex-end",
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: meta.bg,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: meta.color }}>
                    {meta.label} · {meta.actionLabel} →
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      ) : (
        <Empty icon={Briefcase} title={emptyTitle} description={emptyDesc} />
      )}

      {data?.pagination?.totalPages > 1 ? (
        <View style={[u.heading, { justifyContent: "center", gap: 22 }]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Trang trước"
            disabled={page === 1}
            onPress={() => setPage((p) => p - 1)}
            style={{ padding: 12, opacity: page === 1 ? 0.3 : 1 }}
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
            style={{ padding: 12, opacity: page >= data.pagination.totalPages ? 0.3 : 1 }}
          >
            <ArrowRight color={C.green} size={20} />
          </TouchableOpacity>
        </View>
      ) : null}
    </Page>
  );
}
