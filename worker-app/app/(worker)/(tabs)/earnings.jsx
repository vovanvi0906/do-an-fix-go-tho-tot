import React, { useCallback, useMemo, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Wallet, ArrowDownLeft, ShieldCheck } from "lucide-react-native";
import { Page, Heading, Card, Empty, LoadingCards, Section, money, useWorkerUI } from "../../../src/features/workbench/WorkerUI";
import { useWorkerOrders } from "../../../src/features/workbench/useWorkerOrders";

const PERIODS = [
  { key: "TODAY", label: "Hôm nay" },
  { key: "WEEK", label: "Tuần này" },
  { key: "MONTH", label: "Tháng này" },
];

function inPeriod(dateStr, periodKey, now) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  if (periodKey === "TODAY") {
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  }
  if (periodKey === "WEEK") {
    const start = new Date(now);
    const day = start.getDay() || 7;
    start.setDate(start.getDate() - day + 1);
    start.setHours(0, 0, 0, 0);
    return d >= start && d <= now;
  }
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

export default function WorkerEarningsScreen() {
  const { C, u } = useWorkerUI();
  const router = useRouter();
  const [period, setPeriod] = useState("TODAY");
  const { data, loading, error, reload } = useWorkerOrders({
    status: "COMPLETED",
    limit: 50,
  });

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const paid = useMemo(() => {
    const now = new Date();
    return (data?.data || [])
      .filter((o) => o.payment?.status === "PAID")
      .filter((o) => inPeriod(o.payment?.paidAt, period, now));
  }, [data, period]);

  const netTotal = paid.reduce(
    (sum, o) => sum + Number(o.payment.workerPayoutAmount || 0),
    0,
  );
  const fees = paid.reduce(
    (sum, o) => sum + Number(o.payment.commissionAmount || 0),
    0,
  );
  const grossTotal = netTotal + fees;

  return (
    <Page nativeID="worker-earnings-screen" refreshing={loading} onRefresh={reload}>
      <Heading title="Thu nhập" />

      <View style={{ flexDirection: "row", gap: 8 }}>
        {PERIODS.map((p) => {
          const selected = period === p.key;
          return (
            <TouchableOpacity
              key={p.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setPeriod(p.key)}
              style={{
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 10,
                backgroundColor: selected ? C.navy : C.paper,
                borderWidth: 1,
                borderColor: selected ? C.navy : C.line,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: selected ? C.onHero : C.muted }}>
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Card style={{ backgroundColor: C.navy, borderWidth: 0, gap: 12, padding: 18 }}>
        <View style={u.heading}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: C.heroMuted }}>
            Thu nhập ròng
          </Text>
          <Wallet color="#A1E8CA" size={20} />
        </View>
        <Text style={{ fontSize: 30, fontWeight: "800", color: C.onHero, letterSpacing: -0.5 }}>
          {loading || error ? "—" : money(netTotal)}
        </Text>
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
          <ShieldCheck color="#A1E8CA" size={14} />
          <Text style={{ color: C.heroMuted, fontSize: 12 }}>
            Từ các đơn đã xác nhận thanh toán
          </Text>
        </View>
        <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.14)", paddingTop: 12, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.heroMuted, fontSize: 11 }}>Tổng giá trị đơn</Text>
            <Text style={{ color: C.onHero, fontSize: 15, fontWeight: "700", marginTop: 2 }}>
              {loading || error ? "—" : money(grossTotal)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.heroMuted, fontSize: 11 }}>Phí nền tảng</Text>
            <Text style={{ color: C.onHero, fontSize: 15, fontWeight: "700", marginTop: 2 }}>
              {loading || error ? "—" : money(fees)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: "row", gap: 12 }}>
        <Card style={{ flex: 1, gap: 6, padding: 14 }}>
          <Text style={u.body}>Đơn đã thanh toán</Text>
          <Text style={[u.section, { fontSize: 22 }]}>
            {loading || error ? "—" : paid.length}
          </Text>
        </Card>
        <Card style={{ flex: 1, gap: 6, padding: 14 }}>
          <Text style={u.body}>Phí nền tảng</Text>
          <Text style={[u.section, { fontSize: 18 }]}>
            {loading || error ? "—" : money(fees)}
          </Text>
        </Card>
      </View>

      <Section title="Đối soát công việc" />
      {loading ? (
        <LoadingCards />
      ) : error ? (
        <Empty title="Chưa tải được thu nhập" description={error} action="Thử lại" onPress={reload} />
      ) : !paid.length ? (
        <Empty
          icon={Wallet}
          title="Chưa có thu nhập trong khoảng thời gian này"
          description="Thu nhập từ các công việc đã xác nhận thanh toán sẽ xuất hiện tại đây."
        />
      ) : (
        <Card style={{ paddingVertical: 4 }}>
          {paid.map((o, i) => (
            <TouchableOpacity
              key={o.id}
              accessibilityRole="button"
              onPress={() => router.push(`/(worker)/job/${o.id}`)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 14,
                borderBottomWidth: i < paid.length - 1 ? 1 : 0,
                borderBottomColor: C.line,
              }}
            >
              <View style={u.icon}>
                <ArrowDownLeft size={18} color={C.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={u.rowTitle} numberOfLines={1}>
                  {o.service?.name || "Dịch vụ sửa chữa"}
                </Text>
                <Text style={u.body}>
                  #{String(o.id).slice(-6).toUpperCase()} · Đã thanh toán
                </Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: "700", color: C.green }}>
                +{money(o.payment.workerPayoutAmount)}
              </Text>
            </TouchableOpacity>
          ))}
        </Card>
      )}
    </Page>
  );
}
