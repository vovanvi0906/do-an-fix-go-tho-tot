// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { radius, spacing, typography } from '../../../src/theme/tokens';
import React, { useCallback, useState } from "react";
import { View, Text, TouchableOpacity, Modal, Image } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ScanFace,
  Landmark,
  Settings,
  LifeBuoy,
  LogOut,
  Wrench,
  Pencil,
} from "lucide-react-native";
import { countActiveServices } from "../../../src/features/my-services";
import { useAuth } from "../../../src/features/auth";
import { useWorkerFaceStatus } from "../../../src/features/face-verification/hooks/useWorkerFaceStatus";
import { faceShortLabel } from "../../../src/features/face-verification/utils/faceStatus";
import { Page, Heading, Card, Badge, Row, Section, useWorkerUI } from "../../../src/features/workbench/WorkerUI";

const APPROVAL = {
  APPROVED: "Đối tác đã duyệt",
  DRAFT: "Hồ sơ nháp",
  PENDING: "Hồ sơ chờ duyệt",
  REJECTED: "Cần bổ sung hồ sơ",
};

export default function WorkerProfileScreen() {
  const { C, u } = useWorkerUI();
  const { user, logout, refreshProfile } = useAuth();
  const [logoutModal, setLogoutModal] = useState(false);
  const router = useRouter();
  const { status, profile, loading, error, reload } = useWorkerFaceStatus();
  const name =
    profile?.fullName || user?.fullName || user?.name || "Đối tác FixGo";
  const avatarUrl = user?.avatarUrl || user?.workerProfile?.avatarUrl || profile?.avatarUrl;

  useFocusEffect(
    useCallback(() => {
      reload();
      refreshProfile?.();
    }, [reload, refreshProfile]),
  );

  const faceSubtitle = faceShortLabel({ loading, error, status }).text;

  return (
    <Page
      nativeID="worker-profile-screen"
      refreshing={loading}
      onRefresh={reload}
    >
      <Heading title="Tài khoản" />

      <Card nativeID="worker-profile-identity" style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: radius.card,
              backgroundColor: C.mint,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {avatarUrl ? <Image accessibilityLabel="Ảnh đại diện thợ" source={{ uri: avatarUrl }} style={{ width: 60, height: 60, borderRadius: radius.card }} /> : <Text style={{ fontSize: typography.title.fontSize, fontWeight: "700", color: C.green }}>
              {name.trim().slice(0, 1)}
            </Text>}
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text
              nativeID="worker-profile-name"
              accessibilityRole="header"
              numberOfLines={1}
              style={[u.section, { fontSize: typography.section.fontSize }]}
            >
              {name}
            </Text>
            <Text style={u.body} numberOfLines={1}>
              {user?.phone || user?.email || "Tài khoản thợ"}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Sửa thông tin tài khoản"
            onPress={() => router.push("/(worker)/profile/edit")}
            style={{
              padding: spacing.sm,
              borderRadius: radius.control,
              backgroundColor: C.mint,
            }}
          >
            <Pencil size={18} color={C.green} />
          </TouchableOpacity>
        </View>

        <Badge tone={profile?.approvalStatus === "APPROVED" ? "green" : "amber"}>
          {loading
            ? "Đang tải hồ sơ…"
            : APPROVAL[profile?.approvalStatus] || "Chưa tải được hồ sơ"}
        </Badge>
        <View
          style={{
            height: 54,
            borderRadius: radius.control,
            backgroundColor: C.bg,
            borderWidth: 1,
            borderColor: C.line,
            paddingHorizontal: spacing.md,
            justifyContent: "center",
          }}
        >
          <Text style={u.body} numberOfLines={2}>
            {profile?.bio || "Chưa có mô tả giới thiệu."}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            borderTopWidth: 1,
            borderTopColor: C.line,
            paddingTop: spacing.md,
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
              {loading ? "—" : profile ? countActiveServices(profile.workerServices) : "—"}
            </Text>
            <Text style={u.body}>Dịch vụ hoạt động</Text>
          </View>
        </View>
      </Card>

      <Section title="Dịch vụ" />
      <Card style={{ paddingVertical: spacing.xs }}>
        <Row
          icon={Wrench}
          title="Dịch vụ của tôi"
          subtitle={
            loading || !profile
              ? "Xem và đăng ký thêm dịch vụ"
              : `${countActiveServices(profile.workerServices)} dịch vụ đang hoạt động`
          }
          onPress={() => router.push("/(worker)/services")}
        />
      </Card>

      <Section title="Bảo mật và xác thực" />
      <Card style={{ paddingVertical: spacing.xs }}>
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

      <Section title="Quản lý tài chính" />
      <Card style={{ paddingVertical: spacing.xs }}><Row icon={Landmark} title="Tài khoản ngân hàng" subtitle="Thêm, cập nhật và theo dõi xác minh" onPress={() => router.push('/(worker)/bank-account')} /></Card>

      <Section title="Cài đặt và hỗ trợ" />
      <Card style={{ paddingVertical: spacing.xs }}>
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
          onPress={() => setLogoutModal(true)}
        />
      </Card>
      <Modal visible={logoutModal} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: spacing.section }}>
          <View style={{ backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.section, alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: C.line }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: "#FEE2E2", alignItems: "center", justifyContent: "center" }}>
              <LogOut size={24} color="#DC2626" />
            </View>
            <Text style={{ fontSize: typography.section.fontSize, fontWeight: "700", color: C.ink }}>Đăng xuất tài khoản?</Text>
            <Text style={[u.body, { textAlign: "center" }]}>Bạn có thể đăng nhập lại bất cứ lúc nào.</Text>
            <View style={{ flexDirection: "row", gap: spacing.sm, width: "100%", marginTop: spacing.xs }}>
              <TouchableOpacity
                onPress={() => setLogoutModal(false)}
                style={{ flex: 1, paddingVertical: spacing.md, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, alignItems: "center" }}
              >
                <Text style={{ fontSize: typography.caption.fontSize, fontWeight: "600", color: C.ink }}>Ở lại</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setLogoutModal(false); logout(); }}
                style={{ flex: 1, paddingVertical: spacing.md, borderRadius: radius.control, backgroundColor: "#DC2626", alignItems: "center" }}
              >
                <Text style={{ fontSize: typography.caption.fontSize, fontWeight: "700", color: "#FFFFFF" }}>Đăng xuất</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Page>
  );
}
