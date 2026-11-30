import React, { useCallback } from "react";
import { View, Text, Alert } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ScanFace,
  Settings,
  LifeBuoy,
  LogOut,
} from "lucide-react-native";
import { useAuth } from "../../../src/features/auth";
import { useWorkerFaceStatus } from "../../../src/features/face-verification/hooks/useWorkerFaceStatus";
import { Page, Heading, Card, Badge, Row, Section, useWorkerUI } from "../../../src/features/workbench/WorkerUI";

const APPROVAL = {
  APPROVED: "Đối tác đã duyệt",
  DRAFT: "Hồ sơ nháp",
  PENDING: "Hồ sơ chờ duyệt",
  REJECTED: "Cần bổ sung hồ sơ",
};

export default function WorkerProfileScreen() {
  const { C, u } = useWorkerUI();
  const { user, logout } = useAuth();
  const router = useRouter();
  const { status, profile, loading, error, reload } = useWorkerFaceStatus();
  const name =
    profile?.fullName || user?.fullName || user?.name || "Đối tác FixGo";

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const faceSubtitle = loading
    ? "Đang tải trạng thái..."
    : error
      ? "Không thể tải trạng thái"
      : status?.enrollmentStatus === "ENROLLED"
        ? "Đã đăng ký"
        : "Chưa đăng ký";

  return (
    <Page
      nativeID="worker-profile-screen"
      refreshing={loading}
      onRefresh={reload}
    >
      <Heading title="Tài khoản" />

      <Card nativeID="worker-profile-identity" style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 18,
              backgroundColor: C.mint,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: "700", color: C.green }}>
              {name.trim().slice(0, 1)}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              nativeID="worker-profile-name"
              accessibilityRole="header"
              numberOfLines={1}
              style={[u.section, { fontSize: 19 }]}
            >
              {name}
            </Text>
            <Text style={u.body} numberOfLines={1}>
              {user?.phone || user?.email || "Tài khoản thợ"}
            </Text>
          </View>
        </View>

        <Badge tone={profile?.approvalStatus === "APPROVED" ? "green" : "amber"}>
          {loading
            ? "Đang tải hồ sơ…"
            : APPROVAL[profile?.approvalStatus] || "Chưa tải được hồ sơ"}
        </Badge>

        <View
          style={{
            flexDirection: "row",
            borderTopWidth: 1,
            borderTopColor: C.line,
            paddingTop: 12,
          }}
        >
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={u.section}>
              {loading ? "—" : profile?.ratingAvg != null ? Number(profile.ratingAvg).toFixed(1) : "Chưa có"}
            </Text>
            <Text style={u.body}>Đánh giá</Text>
          </View>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={u.section}>
              {loading ? "—" : profile?.totalReviews ?? "—"}
            </Text>
            <Text style={u.body}>Lượt đánh giá</Text>
          </View>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={u.section}>
              {loading ? "—" : profile?.workerServices?.length ?? "—"}
            </Text>
            <Text style={u.body}>Dịch vụ</Text>
          </View>
        </View>
      </Card>

      <Section title="Bảo mật và xác thực" />
      <Card style={{ paddingVertical: 4 }}>
        <Row
          icon={ScanFace}
          title="Xác thực khuôn mặt"
          subtitle={faceSubtitle}
          onPress={() =>
            router.push({
              pathname: "/(worker)/verification/face",
              params: { mode: "enrollment" },
            })
          }
        />
      </Card>

      <Section title="Cài đặt và hỗ trợ" />
      <Card style={{ paddingVertical: 4 }}>
        <Row
          icon={Settings}
          title="Cài đặt"
          subtitle="Tùy chọn ứng dụng"
          onPress={() => router.push("/common/settings")}
        />
        <View style={{ height: 1, backgroundColor: C.line }} />
        <Row
          icon={LifeBuoy}
          title="Trung tâm hỗ trợ"
          subtitle="FixGo luôn sẵn sàng đồng hành"
          onPress={() => router.push("/(worker)/support")}
        />
        <View style={{ height: 1, backgroundColor: C.line }} />
        <Row
          icon={LogOut}
          title="Đăng xuất"
          onPress={() =>
            Alert.alert(
              "Đăng xuất?",
              "Bạn có thể đăng nhập lại bất cứ lúc nào.",
              [
                { text: "Ở lại", style: "cancel" },
                {
                  text: "Đăng xuất",
                  style: "destructive",
                  onPress: () => logout(),
                },
              ],
            )
          }
        />
      </Card>
    </Page>
  );
}
