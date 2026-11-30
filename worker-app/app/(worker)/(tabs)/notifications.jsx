import BankNotifications from '../../../src/features/bank-account/BankNotifications';
import { ServiceNotifications } from '../../../src/features/my-services';
import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, View, Text, TouchableOpacity } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Bell, Briefcase, Wallet, CheckCircle, ChevronRight } from "lucide-react-native";
import { Page, Heading, Card, Empty, LoadingCards, useWorkerUI } from "../../../src/features/workbench/WorkerUI";
import { useWorkerOrders } from "../../../src/features/workbench/useWorkerOrders";
import { getOrderFsmMeta } from "../../../src/utils/orderFsm";

const FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "JOB", label: "Công việc" },
  { key: "EARNING", label: "Thu nhập" },
];

function groupLabel(dateStr, now) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Trước đó";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return "Hôm nay";
  if (diffDays === 1) return "Hôm qua";
  return "Trước đó";
}

export default function WorkerNotificationsScreen() {
  const { C, u } = useWorkerUI();
  const router = useRouter();
  const [filter, setFilter] = useState("ALL");
  const { data, loading, error, reload } = useWorkerOrders({ limit: 20 });

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const grouped = useMemo(() => {
    const now = new Date();
    const list = [...(data?.data || [])]
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .filter((o) => {
        if (filter === "EARNING") return o.payment?.status === "PAID";
        return true;
      });
    const buckets = { "Hôm nay": [], "Hôm qua": [], "Trước đó": [] };
    list.forEach((o) => {
      buckets[groupLabel(o.updatedAt, now)].push(o);
    });
    return Object.entries(buckets).filter(([, items]) => items.length > 0);
  }, [data, filter]);

  const emptyTitle =
    filter === "EARNING"
      ? "Chưa có thông báo thu nhập"
      : filter === "JOB"
        ? "Chưa có thông báo công việc"
        : "Chưa có thông báo";

  return (
    <Page nativeID="worker-notifications-screen" refreshing={loading} onRefresh={reload}>
      <Heading title="Thông báo" />
      <BankNotifications />
      <ServiceNotifications />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((item) => {
          const selected = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(item.key)}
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

      {loading ? (
        <LoadingCards />
      ) : error ? (
        <Empty title="Không thể tải thông báo" description={error} action="Thử lại" onPress={reload} />
      ) : !grouped.length ? (
        <Empty
          icon={Bell}
          title={emptyTitle}
          description="Các cập nhật mới về công việc và thanh toán sẽ xuất hiện tại đây."
        />
      ) : (
        grouped.map(([sectionTitle, items]) => (
          <View key={sectionTitle} style={{ gap: 8 }}>
            <Text style={u.eyebrow}>{sectionTitle.toUpperCase()}</Text>
            <Card style={{ paddingVertical: 4 }}>
              {items.map((o, i) => {
                const meta = getOrderFsmMeta(o.status);
                const isPaid = o.payment?.status === "PAID";
                return (
                  <TouchableOpacity
                    key={o.id}
                    accessibilityRole="button"
                    onPress={() => router.push(`/(worker)/job/${o.id}`)}
                    style={{
                      paddingVertical: 14,
                      flexDirection: "row",
                      gap: 12,
                      alignItems: "center",
                      borderBottomWidth: i < items.length - 1 ? 1 : 0,
                      borderBottomColor: C.line,
                    }}
                  >
                    <View style={u.icon}>
                      {isPaid ? (
                        <Wallet size={19} color={C.green} />
                      ) : o.status === "COMPLETED" ? (
                        <CheckCircle size={19} color={C.green} />
                      ) : (
                        <Briefcase size={19} color={C.green} />
                      )}
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={u.rowTitle} numberOfLines={1}>
                        {meta.label}
                      </Text>
                      <Text style={u.body} numberOfLines={1}>
                        {o.service?.name || o.category?.name || "Dịch vụ tại nhà"} · #
                        {String(o.id).slice(-6).toUpperCase()}
                      </Text>
                      <Text style={{ fontSize: 11, color: C.muted }}>
                        {o.updatedAt ? new Date(o.updatedAt).toLocaleString("vi-VN") : ""}
                      </Text>
                    </View>
                    <ChevronRight size={17} color={C.muted} />
                  </TouchableOpacity>
                );
              })}
            </Card>
          </View>
        ))
      )}
    </Page>
  );
}
