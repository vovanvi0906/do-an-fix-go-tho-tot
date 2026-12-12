// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";
import { Landmark, ChevronDown, Check, X } from "lucide-react-native";
import { Card, useWorkerUI } from "../workbench/WorkerUI";
import { bankStatusLabels, normalizeHolder } from "./bankAccountService";
const dateLabel = (value) =>
  value ? new Date(value).toLocaleString("vi-VN") : "—";
export function AccountVersion({ title, item, children }) {
  const { C, u } = useWorkerUI();
  if (!item) return null;
  return (
    <Card style={{ padding: spacing.none, gap: spacing.none, overflow: "hidden", borderRadius: radius.card }}>
      <View style={{ padding: spacing.xl, gap: spacing.xl }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ width: 44, height: 44, borderRadius: radius.control, backgroundColor: C.input, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line }}><Landmark size={23} color={C.green} /></View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text style={[u.rowTitle, { fontSize: typography.body.fontSize }]}>{item.bankName}</Text>
            <Text style={[u.body, { fontSize: typography.caption.fontSize }]}>{title}</Text>
          </View>
        </View>
        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: C.ink, fontSize: typography.display.fontSize, fontWeight: "600", letterSpacing: 3 }}>{item.maskedAccountNumber}</Text>
          <Text style={{ color: C.muted, fontSize: typography.caption.fontSize, fontWeight: "600", letterSpacing: 1 }}>{normalizeHolder(item.holderName)}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: spacing.sm }}>
          <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "center", backgroundColor: C.input, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.card }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: item.status === "REJECTED" ? C.amber : C.green }} />
            <Text style={{ color: item.status === "REJECTED" ? C.amber : C.green, fontSize: typography.caption.fontSize, fontWeight: "600" }}>{bankStatusLabels[item.status] || item.status}</Text>
          </View>
          <Text style={{ color: C.muted, fontSize: typography.caption.fontSize }}>Cập nhật {dateLabel(item.updatedAt)}</Text>
        </View>
        {item.rejectionReason ? <Text accessibilityRole="alert" style={{ color: C.error }}>Cần bổ sung: {item.rejectionReason}</Text> : null}
      </View>
      {children ? <View style={{ borderTopWidth: 1, borderTopColor: C.line, padding: spacing.xs }}>{children}</View> : null}
    </Card>
  );
}
export function BankPicker({ banks, value, onChange, disabled }) {
  const { C, u } = useWorkerUI();
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState("");
  const selected = banks.find((bank) => bank.id === value);
  const filtered = banks.filter((bank) =>
    normalizeHolder(`${bank.shortName || ""} ${bank.name} ${bank.code} ${(bank.aliases || []).join(" ")}`).includes(
      normalizeHolder(search),
    ),
  );
  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Chọn ngân hàng"
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={{
          padding: spacing.md,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: radius.control,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          minHeight: componentSize.touch,
        }}
      >
        <Landmark size={20} color={C.green} />
        <Text style={[u.rowTitle, { flex: 1 }]}>
          {selected?.shortName || selected?.name || "Chọn ngân hàng"}
        </Text>
        <ChevronDown color={C.muted} size={20} />
      </TouchableOpacity>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: C.overlay,
            justifyContent: "center",
            padding: spacing.xl,
          }}
        >
          <View
            style={{
              backgroundColor: C.paper,
              padding: spacing.xl,
              borderRadius: radius.card,
              maxHeight: "80%",
              gap: spacing.md,
            }}
          >
            <View style={u.heading}>
              <Text style={u.section}>Chọn ngân hàng</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Đóng danh sách ngân hàng"
                onPress={() => setOpen(false)}
                style={{
                  minWidth: 48,
                  minHeight: componentSize.touch,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X color={C.ink} size={22} />
              </TouchableOpacity>
            </View>
            <TextInput
              accessibilityLabel="Tìm ngân hàng"
              value={search}
              onChangeText={setSearch}
              placeholder="Tên hoặc mã ngân hàng"
              placeholderTextColor={C.muted}
              style={{
                color: C.ink,
                backgroundColor: C.input,
                padding: spacing.md,
                borderRadius: radius.control,
              }}
            />
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
              {filtered.map((bank) => (
                <TouchableOpacity
                  key={bank.id}
                  accessibilityRole="radio"
                  accessibilityLabel={bank.name}
                  accessibilityState={{ checked: value === bank.id }}
                  aria-checked={value === bank.id}
                  onPress={() => {
                    onChange(bank.id);
                    setOpen(false);
                    setSearch("");
                  }}
                  style={{
                    minHeight: componentSize.input,
                    paddingVertical: spacing.md,
                    borderBottomWidth: 1,
                    borderBottomColor: C.line,
                    flexDirection: "row",
                    gap: spacing.md,
                  }}
                >
                  <View style={{ flex: 1, gap: spacing.xs }}><Text style={u.rowTitle}>{bank.shortName || bank.name}</Text><Text style={u.body}>{bank.code} · {bank.name}</Text></View>
                  {value === bank.id ? (
                    <Check size={20} color={C.green} />
                  ) : null}
                </TouchableOpacity>
              ))}
              {!banks.length ? (
                <Text style={u.body}>Danh mục ngân hàng chưa tải được. Hãy đóng và tải lại thông tin.</Text>
              ) : !filtered.length ? (
                <Text style={u.body}>Không tìm thấy ngân hàng phù hợp.</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
