// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Switch,
  TouchableOpacity,
  Image,
  Modal,
  AppState,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import * as Crypto from "expo-crypto";
import { Eye, EyeOff, RefreshCw, ChevronRight, Pencil, Power, CheckCircle2 } from "lucide-react-native";
import { useAuth } from "../auth";
import { socketService } from "../../services/socket/socketService";
import { ScreenContainer, ScreenHeader } from "../../components/layout";
import {
  Card,
  Section,
  Button,
  Empty,
  LoadingCards,
  useWorkerUI,
} from "../workbench/WorkerUI";
import {
  bankAccountService as api,
  BANK_ACCOUNT_EVENT,
  normalizeHolder,
  formatHolderInput,
} from "./bankAccountService";
import { AccountVersion, BankPicker } from "./BankAccountParts";
export default function BankAccountScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingCards />;
  if (!user || user.role !== "WORKER")
    return <Redirect href="/(auth)/login-worker" />;
  return <Content key={user.id} />;
}
function Content() {
  const { C, u } = useWorkerUI();
  const [confirmation, setConfirmation] = useState(null);
  const [detailsConfirmed, setDetailsConfirmed] = useState(false);
  const [data, setData] = useState(null),
    [banks, setBanks] = useState([]),
    [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState("");
  const saveRequest = useRef(null);
  const [mode, setMode] = useState("LIST"),
    [editing, setEditing] = useState(null),
    [detail, setDetail] = useState(null);
  const [bankId, setBankId] = useState(""),
    [number, setNumber] = useState(""),
    [holder, setHolder] = useState("");
  const [revealed, setRevealed] = useState(false),
    [reviewing, setReviewing] = useState(false);
  const [challenge, setChallenge] = useState(null),
    [code, setCode] = useState(""),
    [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [evidenceUrl, setEvidenceUrl] = useState(null);
  const alive = useRef(true),
    scope = useRef(0),
    query = useRef(0),
    lock = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      scope.current++;
      query.current++;
    };
  }, []);
  const load = useCallback(async () => {
    const request = ++query.current;
    setLoading(true);
    setLoadError("");
    try {
      const [summary, catalog] = await Promise.all([
        api.getMine(),
        api.getBanks(),
      ]);
      if (!alive.current || request !== query.current) return;
      if (!Array.isArray(summary.accounts) || !Array.isArray(catalog))
        throw new Error("Dữ liệu ngân hàng chưa hợp lệ.");
      setData(summary);
      setBanks(catalog);
    } catch (err) {
      if (alive.current && request === query.current)
        setLoadError(err.message || "Không tải được thông tin ngân hàng.");
    } finally {
      if (alive.current && request === query.current) setLoading(false);
    }
  }, []);
  const reset = () => {
    setMode("LIST");
    setNumber("");
    setRevealed(false);
    setChallenge(null);
    setCode("");
    setReviewing(false);
    setDetailsConfirmed(false);
    setDetail(null);
    setEvidenceUrl(null);
    setConfirmation(null);
  };
  useFocusEffect(
    useCallback(() => {
      scope.current++;
      void load();
      const refresh = () => {
        if (!lock.current) void load();
      };
      socketService.on(BANK_ACCOUNT_EVENT, refresh);
      socketService.on("connect", refresh);
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => {
        scope.current++;
        query.current++;
        reset();
        sub.remove();
        socketService.off(BANK_ACCOUNT_EVENT, refresh);
        socketService.off("connect", refresh);
      };
    }, [load]),
  );
  useEffect(() => {
    if (!challenge) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [challenge]);
  const run = async (task) => {
    if (lock.current) return;
    const current = scope.current;
    query.current++;
    setLoading(false);
    lock.current = true;
    setBusy(true);
    setError("");
    const active = () => alive.current && scope.current === current;
    try {
      await task(active);
    } catch (err) {
      if (active()) {
        setError(err.message || "Chưa xử lý được yêu cầu.");
        if (err.status === 409) {
          setChallenge(null);
          setReviewing(false);
    setDetailsConfirmed(false);
          void load();
        }
      }
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  };
  const startEdit = (account) => {
    reset();
    setEditing(account || null);
    setBankId((account?.latest || account?.current)?.bankId || "");
    setHolder(normalizeHolder((account?.latest || account?.current)?.holderName || data.profileFullName));
    setError("");
    setNotice("");
    setMode("EDIT");
  };
  const bank = banks.find((item) => item.id === bankId);
  const formError = !bank
    ? "Vui lòng chọn ngân hàng."
    : !/^\d{6,32}$/.test(number)
      ? "Số tài khoản cần từ 6 đến 32 chữ số."
      : bank.accountLengths.length &&
          !bank.accountLengths.includes(number.length)
        ? `Độ dài hợp lệ: ${bank.accountLengths.join(", ")} chữ số.`
        : !/^[A-Z]+(?: [A-Z]+)*$/.test(normalizeHolder(holder))
          ? "Vui lòng nhập tên chủ tài khoản bằng chữ hoa không dấu."
          : "";
  const otpLeft = challenge
      ? Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000))
      : 0,
    resendLeft = challenge
      ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000))
      : 0;
  const send = (snapshot, type = "CHANGE") =>
    run(async (active) => {
      const result = await (type === "CHANGE"
        ? api.sendOtp(snapshot)
        : api.sendActionOtp(snapshot));
      if (!active()) return;
      const time = Date.now();
      setNow(time);
      setCode("");
      setChallenge({
        ...result,
        snapshot,
        type,
        requestId: challenge?.requestId || Crypto.randomUUID(),
        expiresAt: time + result.expiresIn * 1000,
        resendAt: time + result.cooldown * 1000,
      });
      if (type === "ACTION") setMode("ACTION");
    });
  const submit = () =>
    run(async (active) => {
      const input = {
        ...challenge.snapshot,
        challengeId: challenge.challengeId,
        code,
        clientRequestId: challenge.requestId,
      };
      const result = await (challenge.type === "CHANGE"
        ? api.submit(input)
        : api.action(input));
      if (active()) {
        setData(result);
        reset();
        setNotice(
          challenge.type === "CHANGE" ? "Đã cập nhật thông tin ngân hàng." : challenge.snapshot.action === "DEFAULT" ? "Đã đặt tài khoản mặc định." : "Đã ngừng sử dụng tài khoản. Lịch sử được giữ nguyên.",
        );
      }
    });
  const saveAccount = () => run(async active => {
    if (!detailsConfirmed) return;
    if (!saveRequest.current) saveRequest.current = {
      bankId, accountNumber: number, holderName: normalizeHolder(holder), expectedRevision: editing?.revision || 0,
      ...(editing ? { accountId: editing.id } : {}), clientRequestId: Crypto.randomUUID(),
    };
    const result = await api.submit(saveRequest.current);
    if (active()) { setData(result); reset(); saveRequest.current = null; setNotice('Đã lưu tài khoản ngân hàng.'); }
  });
  const action = (account, type) => setConfirmation({ account, type });
  const inputStyle = {
    minHeight: 48,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    color: C.ink,
    backgroundColor: C.input,
  };
  const otp = challenge ? (
    <Card style={{ gap: spacing.md }}>
      <Text style={u.section}>Xác thực thao tác bằng OTP FixGo</Text>
      <Text style={u.body}>
        Mã đã gửi tới {challenge.maskedPhone}.{" "}
        {otpLeft ? `Còn ${otpLeft} giây.` : "Mã đã hết hạn."} Không nhập OTP
        ngân hàng tại đây.
      </Text>
      <TextInput
        accessibilityLabel="Mã OTP FixGo"
        keyboardType="number-pad"
        secureTextEntry
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChangeText={(value) => setCode(value.replace(/\D/g, ""))}
        editable={!busy && otpLeft > 0}
        style={inputStyle}
      />
      <Button
        disabled={busy || !/^\d{6}$/.test(code) || !otpLeft}
        onPress={submit}
      >
        {busy ? "Đang xử lý…" : "Xác nhận thao tác"}
      </Button>
      <Button
        secondary
        disabled={busy || resendLeft > 0}
        onPress={() => send(challenge.snapshot, challenge.type)}
      >
        {resendLeft ? `Gửi lại sau ${resendLeft}s` : "Gửi lại OTP"}
      </Button>
    </Card>
  ) : null;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenContainer nativeID="worker-bank-account-screen">
        <ScreenHeader title="Tài khoản ngân hàng" />
        {loading ? (
          <LoadingCards />
        ) : loadError ? (
          <Empty
            title="Chưa tải được thông tin"
            description={loadError}
            action="Thử lại"
            onPress={load}
          />
        ) : data ? (
          <>
            {notice ? (
              <View accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderRadius: radius.control, backgroundColor: C.input, borderWidth: 1, borderColor: C.line }}><CheckCircle2 size={18} color={C.green} /><Text style={{ color: C.green, fontSize: typography.caption.fontSize, flex: 1 }}>{notice}</Text></View>
            ) : null}
            {mode === "LIST" ? (
              <>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}>
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <Text style={[u.section, { fontSize: typography.section.fontSize }]}>Tài khoản nhận tiền</Text>
                    <Text style={[u.body, { fontSize: typography.caption.fontSize }]}>{data.accounts.filter(item => item.isActive).length}/{data.maxAccounts} tài khoản đang sử dụng</Text>
                  </View>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Tải lại thông tin ngân hàng" disabled={busy} onPress={load} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line, borderRadius: radius.control }}><RefreshCw size={18} color={C.muted} /></TouchableOpacity>
                </View>
                {!data.accounts.length ? (
                  <Empty
                    title="Chưa có tài khoản ngân hàng"
                    description="Thêm tài khoản ngân hàng để đăng ký thông tin nhận chi trả từ FixGo."
                    action="Thêm tài khoản ngân hàng"
                    onPress={() => startEdit(null)}
                  />
                ) : (
                  data.accounts.map((account) => (
                    <View key={account.id} style={{ gap: spacing.sm, opacity: account.isActive ? 1 : 0.65 }}>
                      <AccountVersion
                        title={account.isActive ? (account.isDefault ? "Tài khoản mặc định" : "Tài khoản nhận tiền") : "Đã ngừng sử dụng"}
                        item={account.current || account.latest}
                      >
                        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                          <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => run(async active => { const result = await api.getAccount(account.id); if (active()) { setDetail(result); setMode("DETAIL"); } })} style={{ flex: 1, minHeight: componentSize.touch, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs }}>
                            <Text style={{ color: C.ink, fontSize: typography.caption.fontSize, fontWeight: "600" }}>Xem chi tiết</Text><ChevronRight size={15} color={C.muted} />
                          </TouchableOpacity>
                          {account.isActive ? <>
                            <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => startEdit(account)} style={{ flex: 1, minHeight: componentSize.touch, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs }}><Pencil size={15} color={C.green} /><Text style={{ color: C.green, fontSize: typography.caption.fontSize, fontWeight: "600" }}>Chỉnh sửa</Text></TouchableOpacity>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ngừng sử dụng" disabled={busy} onPress={() => action(account, "DEACTIVATE")} style={{ width: 46, minHeight: componentSize.touch, alignItems: "center", justifyContent: "center" }}><Power size={17} color={C.muted} /></TouchableOpacity>
                          </> : null}
                        </View>
                        {account.current?.status === "VERIFIED" && account.current.verificationMethod && account.isActive && !account.isDefault ? <Button secondary disabled={busy} onPress={() => action(account, "DEFAULT")}>Đặt làm mặc định</Button> : null}
                      </AccountVersion>
                      {account.latest?.id !== account.current?.id && account.current ? <AccountVersion title="Thông tin đã lưu mới nhất" item={account.latest} /> : null}
                    </View>
                  ))
                )}
                {data.accounts.length > 0 &&
                data.accounts.filter((item) => item.isActive).length <
                  data.maxAccounts ? (
                  <Button disabled={busy} onPress={() => startEdit(null)}>
                    Thêm tài khoản ngân hàng
                  </Button>
                ) : null}
                <Text style={[u.body, { fontSize: typography.caption.fontSize, textAlign: "center", paddingHorizontal: spacing.lg, lineHeight: typography.caption.lineHeight }]}>Quản lý thông tin nhận tiền từ FixGo. Bạn vẫn có thể nhận và làm đơn khi chưa thêm tài khoản.</Text>
              </>
            ) : mode === "DETAIL" ? (
              <>
                <Section title="Lịch sử tài khoản" />
                {detail?.history.map((item) => (
                  <View key={item.id} style={{ gap: spacing.sm }}>
                    <AccountVersion
                      title={`Phiên bản ${item.version}`}
                      item={item}
                    />
                    {item.evidenceId ? (
                      <Button
                        secondary
                        onPress={() =>
                          run(async (active) => {
                            const result = await api.readEvidence(
                              item.evidenceId,
                            );
                            if (active()) setEvidenceUrl(result.url);
                          })
                        }
                      >
                        Xem bằng chứng của tôi
                      </Button>
                    ) : null}
                  </View>
                ))}
                <Button secondary onPress={reset}>
                  Quay lại danh sách
                </Button>
              </>
            ) : mode === "ACTION" ? (
              <>
                {otp}
                <Button secondary disabled={busy} onPress={reset}>
                  Hủy thao tác
                </Button>
              </>
            ) : (
              <>
                <Section
                  title={
                    editing ? "Cập nhật tài khoản" : "Thêm tài khoản ngân hàng"
                  }
                />
                <Card style={{ gap: spacing.md }}>
                  <Text style={u.body}>
                    Nhập thông tin tài khoản nhận tiền và xác nhận lưu. Không nhập số thẻ ATM, PIN hoặc mật khẩu ngân hàng.
                  </Text>
                  {!reviewing ? (
                    <>
                      <Text style={u.rowTitle}>Ngân hàng</Text>
                      <BankPicker
                        banks={banks}
                        value={bankId}
                        onChange={setBankId}
                        disabled={busy}
                      />
                      <Text style={u.rowTitle}>Số tài khoản</Text>
                      <View style={{ flexDirection: "row", gap: spacing.sm }}>
                        <TextInput
                          accessibilityLabel="Số tài khoản ngân hàng"
                          secureTextEntry={!revealed}
                          keyboardType="number-pad"
                          autoComplete="off"
                          value={number}
                          onChangeText={(value) =>
                            setNumber(value.replace(/\s/g, ""))
                          }
                          maxLength={32}
                          editable={!busy}
                          style={[inputStyle, { flex: 1 }]}
                        />
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={
                            revealed ? "Ẩn số tài khoản" : "Hiện số tài khoản"
                          }
                          onPress={() => setRevealed(!revealed)}
                          style={{
                            minHeight: componentSize.touch,
                            minWidth: 48,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {revealed ? (
                            <EyeOff color={C.muted} />
                          ) : (
                            <Eye color={C.muted} />
                          )}
                        </TouchableOpacity>
                      </View>
                      <Text style={u.rowTitle}>Tên chủ tài khoản</Text>
                      <TextInput
                        accessibilityLabel="Tên chủ tài khoản"
                        value={holder}
                        onChangeText={(value) => setHolder(formatHolderInput(value))}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        spellCheck={false}
                        onBlur={() => setHolder(normalizeHolder(holder))}
                        editable={!busy}
                        maxLength={100}
                        style={inputStyle}
                      />
                      <Text style={u.body}>
                        Nhập đúng tên chủ tài khoản ngân hàng nhận tiền. Có thể dùng tài khoản của người khác. Tên được tự chuyển thành CHỮ HOA KHÔNG DẤU.
                      </Text>
                      {formError ? (
                        <Text style={{ color: C.amber }}>{formError}</Text>
                      ) : null}
                      {!banks.length ? <Text style={{ color: C.amber }}>Danh mục ngân hàng chưa được admin cấu hình.</Text> : null}
                      <Button
                        disabled={busy || !!formError}
                        onPress={() => {
                          saveRequest.current = null;
                          setDetailsConfirmed(false);
                          setReviewing(true);
                          setRevealed(false);
                          setError("");
                        }}
                      >
                        Kiểm tra thông tin
                      </Button>
                    </>
                  ) : (
                    <>
                      <Text style={u.rowTitle}>
                        {bank?.name} · •••• {number.slice(-4)}
                      </Text>
                      <Text style={u.body}>{holder}</Text>
                      <Text style={u.body}>
                        Kiểm tra lại ngân hàng, số tài khoản và tên chủ tài khoản trước khi lưu.
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                        <Switch accessibilityLabel="Xác nhận thông tin tài khoản chính xác" value={detailsConfirmed} disabled={busy} onValueChange={setDetailsConfirmed} />
                        <Text style={[u.body, { flex: 1 }]}>Tôi xác nhận ngân hàng, số tài khoản và tên chủ tài khoản đã nhập là chính xác.</Text>
                      </View>
                      <Button disabled={busy || !detailsConfirmed} onPress={saveAccount}>{busy ? 'Đang lưu…' : 'Xác nhận lưu'}</Button>
                      <Button
                        secondary
                        disabled={busy}
                        onPress={() => {
                          setReviewing(false);
    setDetailsConfirmed(false);
                          setChallenge(null);
                          setCode("");
                        }}
                      >
                        Sửa thông tin
                      </Button>
                    </>
                  )}
                </Card>
                {otp}
                <Button secondary disabled={busy} onPress={reset}>
                  Quay lại danh sách
                </Button>
              </>
            )}
          </>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={{ color: C.error }}>
            {error}
          </Text>
        ) : null}
        <Modal
          visible={!!confirmation}
          transparent
          onRequestClose={() => setConfirmation(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: C.overlay,
              padding: spacing.xl,
              justifyContent: "center",
            }}
          >
            <View
              accessibilityViewIsModal
              style={{
                backgroundColor: C.paper,
                padding: spacing.xl,
                borderRadius: radius.card,
                gap: spacing.lg,
              }}
            >
              <Text accessibilityRole="header" style={u.section}>
                {confirmation?.type === "DEFAULT"
                  ? "Đặt làm tài khoản mặc định?"
                  : "Ngừng sử dụng tài khoản?"}
              </Text>
              <Text style={u.body}>
                {confirmation?.type === "DEFAULT"
                  ? "Thay đổi này không chuyển tiền. Tài khoản đã xác minh có thể dùng để nhận tiền rút từ Ví FixGo sau khi admin đối soát."
                  : "Lịch sử vẫn được giữ lại. Nếu ngừng tài khoản mặc định, bạn sẽ chưa có mặc định cho tới khi tự chọn lại tài khoản đã xác minh."}
              </Text>
              <Button
                disabled={busy}
                onPress={() => {
                  if (!confirmation) return;
                  const selected = confirmation;
                  setConfirmation(null);
                  void send(
                    {
                      accountId: selected.account.id,
                      action: selected.type,
                      expectedRevision: selected.account.revision,
                    },
                    "ACTION",
                  );
                }}
              >
                Xác thực bằng OTP FixGo
              </Button>
              <Button
                secondary
                disabled={busy}
                onPress={() => setConfirmation(null)}
              >
                Hủy
              </Button>
            </View>
          </View>
        </Modal>
        <Modal
          visible={!!evidenceUrl}
          transparent
          onRequestClose={() => setEvidenceUrl(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: C.overlay,
              padding: spacing.xl,
              justifyContent: "center",
              gap: spacing.md,
            }}
          >
            {evidenceUrl ? (
              <Image
                source={{ uri: evidenceUrl }}
                style={{ height: "75%", width: "100%" }}
                resizeMode="contain"
              />
            ) : null}
            <Button onPress={() => setEvidenceUrl(null)}>
              Đóng bằng chứng
            </Button>
          </View>
        </Modal>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
