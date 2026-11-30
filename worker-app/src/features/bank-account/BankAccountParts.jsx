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
    <Card style={{ padding: 0, gap: 0, overflow: "hidden", borderRadius: 20 }}>
      <View style={{ padding: 20, gap: 20 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.input, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line }}><Landmark size={23} color={C.green} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[u.rowTitle, { fontSize: 15 }]}>{item.bankName}</Text>
            <Text style={[u.body, { fontSize: 12 }]}>{title}</Text>
          </View>
        </View>
        <View style={{ gap: 7 }}>
          <Text style={{ color: C.ink, fontSize: 27, fontWeight: "600", letterSpacing: 3 }}>{item.maskedAccountNumber}</Text>
          <Text style={{ color: C.muted, fontSize: 13, fontWeight: "600", letterSpacing: 1 }}>{normalizeHolder(item.holderName)}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <View style={{ flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: C.input, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: item.status === "REJECTED" ? C.amber : C.green }} />
            <Text style={{ color: item.status === "REJECTED" ? C.amber : C.green, fontSize: 12, fontWeight: "600" }}>{bankStatusLabels[item.status] || item.status}</Text>
          </View>
          <Text style={{ color: C.muted, fontSize: 11 }}>Cập nhật {dateLabel(item.updatedAt)}</Text>
        </View>
        {item.rejectionReason ? <Text accessibilityRole="alert" style={{ color: C.error }}>Cần bổ sung: {item.rejectionReason}</Text> : null}
      </View>
      {children ? <View style={{ borderTopWidth: 1, borderTopColor: C.line, padding: 6 }}>{children}</View> : null}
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
          padding: 14,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 48,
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
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: C.paper,
              padding: 20,
              borderRadius: 16,
              maxHeight: "80%",
              gap: 14,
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
                  minHeight: 48,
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
                padding: 14,
                borderRadius: 12,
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
                    minHeight: 56,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: C.line,
                    flexDirection: "row",
                    gap: 12,
                  }}
                >
                  <View style={{ flex: 1, gap: 4 }}><Text style={u.rowTitle}>{bank.shortName || bank.name}</Text><Text style={u.body}>{bank.code} · {bank.name}</Text></View>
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
