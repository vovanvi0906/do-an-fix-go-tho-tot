// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { radius, spacing, typography } from '../../../src/theme/tokens';
import React, { useCallback, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Wallet, ArrowDownLeft, ShieldCheck, Landmark } from "lucide-react-native";
import { Page, Heading, Card, Empty, LoadingCards, Section, Row, Button, money, useWorkerUI } from "../../../src/features/workbench/WorkerUI";
import { useRecordedEarnings } from '../../../src/features/bank-account/useRecordedEarnings';

const PERIODS = [
  { key: "TODAY", label: "Hôm nay" },
  { key: "WEEK", label: "Tuần này" },
  { key: "MONTH", label: "Tháng này" },
];

export default function WorkerEarningsScreen() {
  const { C, u } = useWorkerUI();
  const router = useRouter();
  const [period, setPeriod] = useState("TODAY");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useRecordedEarnings(period, page);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  const paid = data?.data || [];
  const netTotal = Number(data?.summary?.net || 0);
  const fees = Number(data?.summary?.commission || 0);
  const grossTotal = Number(data?.summary?.gross || 0);

  return (
    <Page nativeID="worker-earnings-screen" refreshing={loading} onRefresh={reload}>
      <Heading title="Thu nhập" />
      <Card><Row icon={Wallet} title="Ví FixGo · Nạp / Rút" subtitle="Xem điều kiện nhận đơn, nạp/rút và phí ví" onPress={() => router.push('/(worker)/wallet')} /></Card>

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        {PERIODS.map((p) => {
          const selected = period === p.key;
          return (
            <TouchableOpacity
              key={p.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => { setPeriod(p.key); setPage(1); }}
              style={{
                borderRadius: radius.control,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                backgroundColor: selected ? C.navy : C.paper,
                borderWidth: 1,
                borderColor: selected ? C.navy : C.line,
              }}
            >
              <Text style={{ fontSize: typography.caption.fontSize, fontWeight: "600", color: selected ? C.onHero : C.muted }}>
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Card style={{ backgroundColor: C.navy, borderWidth: 0, gap: spacing.md, padding: spacing.lg }}>
        <View style={u.heading}>
          <Text style={{ fontSize: typography.caption.fontSize, fontWeight: "600", color: C.heroMuted }}>
            Thu nhập ròng
          </Text>
          <Wallet color="#A1E8CA" size={20} />
        </View>
        <Text style={{ fontSize: typography.display.fontSize, fontWeight: '700', color: C.onHero, letterSpacing: -0.5 }}>
          {loading || error ? "—" : money(netTotal)}
        </Text>
        <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "center" }}>
          <ShieldCheck color="#A1E8CA" size={14} />
          <Text style={{ color: C.heroMuted, fontSize: typography.caption.fontSize }}>
            Từ các đơn đã xác nhận thanh toán
          </Text>
        </View>
        <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.14)", paddingTop: spacing.md, gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.heroMuted, fontSize: typography.caption.fontSize }}>Tổng giá trị đơn</Text>
            <Text style={{ color: C.onHero, fontSize: typography.body.fontSize, fontWeight: "700", marginTop: spacing.none }}>
              {loading || error ? "—" : money(grossTotal)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.heroMuted, fontSize: typography.caption.fontSize }}>Phí nền tảng</Text>
            <Text style={{ color: C.onHero, fontSize: typography.body.fontSize, fontWeight: "700", marginTop: spacing.none }}>
              {loading || error ? "—" : money(fees)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <Card style={{ flex: 1, gap: spacing.xs, padding: spacing.md }}>
          <Text style={u.body}>Đơn đã thanh toán</Text>
          <Text style={[u.section, { fontSize: typography.title.fontSize }]}>
            {loading || error ? "—" : paid.length}
          </Text>
        </Card>
        <Card style={{ flex: 1, gap: spacing.xs, padding: spacing.md }}>
          <Text style={u.body}>Phí nền tảng</Text>
          <Text style={[u.section, { fontSize: typography.section.fontSize }]}>
            {loading || error ? "—" : money(fees)}
          </Text>
        </Card>
      </View>

      <Card style={{ paddingVertical: spacing.xs }}><Row icon={Landmark} title="Tài khoản ngân hàng" subtitle="Quản lý thông tin nhận thu nhập" onPress={() => router.push('/(worker)/bank-account')} /></Card>
      <Text style={u.body}>Thu nhập ghi nhận từ toàn bộ đơn đã hoàn tất và có payment PAID trong khoảng chọn. Không phải số dư hoặc tiền đã chuyển vào ngân hàng; hệ thống chưa có dữ liệu chi trả đã đối soát.</Text>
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
        <Card style={{ paddingVertical: spacing.xs }}>
          {paid.map((o, i) => (
            <TouchableOpacity
              key={o.id}
              accessibilityRole="button"
              onPress={() => router.push(`/(worker)/job/${o.id}`)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.md,
                paddingVertical: spacing.md,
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
              <Text style={{ fontSize: typography.body.fontSize, fontWeight: "700", color: C.green }}>
                +{money(o.payment.workerPayoutAmount)}
              </Text>
            </TouchableOpacity>
          ))}
        </Card>
      )}
      {!loading && !error && data?.pagination?.totalPages > 1 ? <View style={{ flexDirection: 'row', gap: spacing.md }}><Button secondary disabled={page <= 1} onPress={() => setPage(page - 1)}>Trước</Button><Button secondary disabled={page >= data.pagination.totalPages} onPress={() => setPage(page + 1)}>Sau</Button></View> : null}
    </Page>
  );
}
