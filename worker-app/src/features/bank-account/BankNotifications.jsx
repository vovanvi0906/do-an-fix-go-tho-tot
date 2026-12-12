import { spacing } from '../../theme/tokens';
import React, { useCallback, useRef, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  bankAccountService as api,
  BANK_ACCOUNT_EVENT,
} from "./bankAccountService";
import { socketService } from "../../services/socket/socketService";
import { useAuth } from "../auth";
import {
  Card,
  Section,
  Button,
  LoadingCards,
  useWorkerUI,
} from "../workbench/WorkerUI";
const labels = {
  SUBMITTED: "Đã lưu thông tin tài khoản ngân hàng",
  VERIFIED: "Tài khoản đã được xác minh thủ công",
  REJECTED: "Tài khoản ngân hàng cần bổ sung",
  DEFAULT_CHANGED: "Đã đổi tài khoản mặc định",
  DEACTIVATED: "Đã ngừng sử dụng tài khoản",
};
export default function BankNotifications() {
  const { user } = useAuth();
  return <UserBankNotifications key={user?.id || "guest"} />;
}
function UserBankNotifications() {
  const { C, u } = useWorkerUI(),
    router = useRouter();
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [page, setPage] = useState(1);
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const result = await api.events(page);
      if (!Array.isArray(result?.items)) throw new Error("Invalid bank events");
      if (request === sequence.current) {
        setData(result);
        setError("");
      }
    } catch {
      if (request === sequence.current)
        setError("Chưa tải được thông báo ngân hàng.");
    }
  }, [page]);
  useFocusEffect(
    useCallback(() => {
      void load();
      socketService.on(BANK_ACCOUNT_EVENT, load);
      socketService.on("connect", load);
      return () => {
        sequence.current++;
        socketService.off(BANK_ACCOUNT_EVENT, load);
        socketService.off("connect", load);
      };
    }, [load]),
  );
  return (
    <View style={{ gap: spacing.md }}>
      <Section title="Thông báo ngân hàng" />
      {error ? (
        <Card>
          <Text style={u.body}>{error}</Text>
          <Button secondary onPress={load}>
            Thử lại thông báo ngân hàng
          </Button>
        </Card>
      ) : !data ? (
        <LoadingCards />
      ) : (
        <>
          {!data.items.length ? (
            <Text style={u.body}>Chưa có cập nhật tài khoản ngân hàng.</Text>
          ) : (
            <Card>
              {data.items.map((item) => (
                <TouchableOpacity
                  key={item.eventId}
                  accessibilityRole="button"
                  onPress={() => router.push("/(worker)/bank-account")}
                  style={{
                    minHeight: 64,
                    paddingVertical: spacing.md,
                    borderBottomWidth: 1,
                    borderBottomColor: C.line,
                  }}
                >
                  <Text style={u.rowTitle}>
                    {labels[item.type] || "Cập nhật tài khoản ngân hàng"}
                  </Text>
                  <Text style={u.body}>
                    Số cuối {item.lastFour} ·{" "}
                    {new Date(item.at).toLocaleString("vi-VN")}
                  </Text>
                </TouchableOpacity>
              ))}
            </Card>
          )}
          {data.totalPages > 1 ? (
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <Button
                secondary
                disabled={page <= 1}
                onPress={() => setPage(page - 1)}
              >
                Trước
              </Button>
              <Button
                secondary
                disabled={page >= data.totalPages}
                onPress={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
