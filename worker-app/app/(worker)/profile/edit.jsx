import { radius, spacing, typography } from '../../../src/theme/tokens';
import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Modal } from "react-native";
import { AppAlert as Alert } from '../../../src/components/feedback/appAlert';
import { useRouter } from "expo-router";
import { CheckCircle2 } from "lucide-react-native";
import {
  Page,
  Heading,
  Card,
  Button,
  useWorkerUI,
} from "../../../src/features/workbench/WorkerUI";
import { apiClient } from "../../../src/services/api/apiClient";
import { useAuth } from "../../../src/features/auth";
import WorkerAvatarEditor from '../../../src/features/profile/components/WorkerAvatarEditor';

export default function EditWorkerProfileScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const { C, u } = useWorkerUI();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedModal, setSavedModal] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    apiClient
      .get("/workers/me")
      .then((res) => {
        const p = res?.data || res || {};
        setFullName(p.fullName || "");
        setPhone(p.phone || p.user?.phone || "");
        setBio(p.bio || "");
        setAvatarUrl(p.avatarUrl || p.user?.avatarUrl || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (saving || uploadingAvatar || loading) return;
    if (!fullName.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập họ và tên.");
      return;
    }
    setSaving(true);
    try {
      await apiClient.patch("/workers/me", {
        fullName: fullName.trim(),
        bio: bio.trim(),
      });
      await refreshProfile?.();
      setSavedModal(true);
    } catch (err) {
      Alert.alert("Lỗi", err?.message || "Không thể cập nhật hồ sơ.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page nativeID="worker-profile-edit-screen">
      <Heading title="Sửa thông tin tài khoản" />
      <Card style={{ gap: spacing.md }}>
        <WorkerAvatarEditor key={user?.id} initialUrl={avatarUrl} disabled={loading || saving} onBusyChange={setUploadingAvatar} />
        <View style={{ gap: spacing.xs }}>
          <Text style={u.body}>Họ và tên</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Nhập họ và tên"
            placeholderTextColor={C.muted}
            editable={!loading && !saving}
            style={{
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: radius.control,
              padding: spacing.md,
              color: C.ink,
              fontSize: typography.body.fontSize,
            }}
          />
        </View>
        <View style={{ gap: spacing.xs }}>
          <Text style={u.body}>Số điện thoại</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Nhập số điện thoại"
            placeholderTextColor={C.muted}
            keyboardType="phone-pad"
            editable={!loading && !saving}
            style={{
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: radius.control,
              padding: spacing.md,
              color: C.ink,
              fontSize: typography.body.fontSize,
            }}
          />
        </View>
        <View style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={u.body}>Giới thiệu / Kinh nghiệm</Text>
            <Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>{bio.length}/150</Text>
          </View>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="Mô tả ngắn về kinh nghiệm làm việc"
            placeholderTextColor={C.muted}
            multiline
            maxLength={150}
            numberOfLines={3}
            editable={!loading && !saving}
            style={{
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: radius.control,
              padding: spacing.md,
              color: C.ink,
              fontSize: typography.caption.fontSize,
              minHeight: 84,
              textAlignVertical: "top",
            }}
          />
        </View>
        <Button onPress={handleSave} disabled={loading || saving || uploadingAvatar}>
          {saving ? "Đang lưu..." : "Lưu thay đổi"}
        </Button>
      </Card>
      <Modal visible={savedModal} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: spacing.section }}>
          <View style={{ backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.section, alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: C.line }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }}>
              <CheckCircle2 size={30} color={C.green} />
            </View>
            <Text style={{ fontSize: typography.section.fontSize, fontWeight: "700", color: C.ink }}>Cập nhật thành công</Text>
            <Text style={[u.body, { textAlign: "center" }]}>Thông tin tài khoản của bạn đã được lưu.</Text>
            <View style={{ width: "100%", marginTop: spacing.xs }}>
              <Button onPress={() => { setSavedModal(false); router.back(); }}>Hoàn tất</Button>
            </View>
          </View>
        </View>
      </Modal>
    </Page>
  );
}
