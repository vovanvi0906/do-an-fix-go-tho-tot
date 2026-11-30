import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Alert, Modal } from "react-native";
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

export default function EditWorkerProfileScreen() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { C, u } = useWorkerUI();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedModal, setSavedModal] = useState(false);

  useEffect(() => {
    apiClient
      .get("/workers/me")
      .then((res) => {
        const p = res?.data || res || {};
        setFullName(p.fullName || "");
        setPhone(p.phone || p.user?.phone || "");
        setBio(p.bio || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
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
      await refreshUser?.();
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
      <Card style={{ gap: 14 }}>
        <View style={{ gap: 6 }}>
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
              borderRadius: 12,
              padding: 12,
              color: C.ink,
              fontSize: 15,
            }}
          />
        </View>
        <View style={{ gap: 6 }}>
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
              borderRadius: 12,
              padding: 12,
              color: C.ink,
              fontSize: 15,
            }}
          />
        </View>
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={u.body}>Giới thiệu / Kinh nghiệm</Text>
            <Text style={{ fontSize: 12, color: C.muted }}>{bio.length}/150</Text>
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
              borderRadius: 12,
              padding: 12,
              color: C.ink,
              fontSize: 14,
              minHeight: 84,
              textAlignVertical: "top",
            }}
          />
        </View>
        <Button onPress={handleSave} disabled={loading || saving}>
          {saving ? "Đang lưu..." : "Lưu thay đổi"}
        </Button>
      </Card>
      <Modal visible={savedModal} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: C.paper, borderRadius: 20, padding: 24, alignItems: "center", gap: 12, borderWidth: 1, borderColor: C.line }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }}>
              <CheckCircle2 size={30} color={C.green} />
            </View>
            <Text style={{ fontSize: 18, fontWeight: "700", color: C.ink }}>Cập nhật thành công</Text>
            <Text style={[u.body, { textAlign: "center" }]}>Thông tin tài khoản của bạn đã được lưu.</Text>
            <View style={{ width: "100%", marginTop: 6 }}>
              <Button onPress={() => { setSavedModal(false); router.back(); }}>Hoàn tất</Button>
            </View>
          </View>
        </View>
      </Modal>
    </Page>
  );
}
