// sizefile-exception: Existing admin financial management page; modular tabs extracted into ./components/*.
import WalletDialog from "./WalletDialog";
import BankCombobox from "./BankCombobox";
import FinanceOverviewTab from "./components/FinanceOverviewTab";
import OrderPaymentsTab from "./components/OrderPaymentsTab";
import GlobalLedgerTab from "./components/GlobalLedgerTab";
import ReconciliationTab from "./components/ReconciliationTab";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Wallet,
  Landmark,
  Plus,
  RefreshCw,
  ArrowDownLeft,
  ShieldCheck,
  Copy,
  Clock3,
  ArrowUpRight,
  ChevronRight,
  Inbox,
  Settings2,
  PencilLine,
  Check,
} from "lucide-react";
import { walletService } from "./walletService";
import { socketService } from "../../services/socket/socketService";
const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;
const statusName = {
  PENDING: "Chờ đối soát",
  APPROVED: "Đã duyệt",
  REJECTED: "Đã từ chối",
  CANCELLED: "Đã hủy",
};
const message = (err) => {
  const text = err?.response?.data?.message;
  return Array.isArray(text)
    ? text.join(", ")
    : text || err.message || "Không thể xử lý. Vui lòng thử lại.";
};
const panel =
  "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 dark:border-slate-700/60 dark:bg-[#111c2e] dark:shadow-none";
const input =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sky-900/10 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50";
const secondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800";
export default function PaymentsWalletPage() {
  const [showPolicy, setShowPolicy] = useState(false),
    [policyAmount, setPolicyAmount] = useState("");
  const [tab, setTab] = useState("requests");
  const [banks, setBanks] = useState([]),
    [bankLoading, setBankLoading] = useState(false),
    [bankError, setBankError] = useState("");
  const loadBanks = useCallback(async () => {
    setBankLoading(true);
    setBankError("");
    try {
      setBanks(
        (await walletService.banks()).filter((bank) => bank.isActive !== false),
      );
    } catch (err) {
      setBanks([]);
      setBankError(message(err));
    } finally {
      setBankLoading(false);
    }
  }, []);
  const [workerSearch, setWorkerSearch] = useState(""),
    [workers, setWorkers] = useState([]),
    [workerLedger, setWorkerLedger] = useState(null),
    [ledgerPage, setLedgerPage] = useState(1);
  const [data, setData] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [status, setStatus] = useState("PENDING"),
    [page, setPage] = useState(1);
  const [showAccount, setShowAccount] = useState(false),
    [account, setAccount] = useState({
      bankName: "",
      bankCode: "",
      accountNumber: "",
      holderName: "",
    });
  const [selected, setSelected] = useState(null),
    [review, setReview] = useState({
      status: "APPROVED",
      note: "",
      bankTransferRef: "",
    }),
    [revealed, setRevealed] = useState(null);
  const [adjustment, setAdjustment] = useState({
      workerId: "",
      kind: "BONUS",
      amount: "",
      note: "",
    }),
    [pending, setPending] = useState(false);
  const lock = useRef(false),
    request = useRef(null),
    generation = useRef(0);
  const load = useCallback(async () => {
    const version = ++generation.current;
    setLoading(true);
    try {
      const result = await walletService.overview({ status, page });
      if (version === generation.current) {
        setData(result);
        setError("");
      }
    } catch (err) {
      if (version === generation.current) {
        setData(null);
        setError(message(err));
      }
    } finally {
      if (version === generation.current) setLoading(false);
    }
  }, [status, page]);
  const refreshQuietly = useCallback(async () => {
    try {
      const result = await walletService.overview({ status, page });
      setData(result);
    } catch (_) {}
  }, [status, page]);
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
    };
  }, [load]);
  useEffect(() => {
    const onWalletEvent = () => {
      void refreshQuietly();
    };
    try {
      socketService?.connect?.();
      socketService?.joinAdminRoom?.();
      socketService?.on?.("wallet:request_created", onWalletEvent);
      socketService?.on?.("wallet:request_updated", onWalletEvent);
      socketService?.on?.("dashboard.refresh", onWalletEvent);
    } catch (_) {}
    return () => {
      try {
        socketService?.off?.("wallet:request_created", onWalletEvent);
        socketService?.off?.("wallet:request_updated", onWalletEvent);
        socketService?.off?.("dashboard.refresh", onWalletEvent);
      } catch (_) {}
    };
  }, [refreshQuietly]);
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(
      () =>
        walletService
          .workers(workerSearch)
          .then((rows) => {
            if (alive) setWorkers(rows);
          })
          .catch((err) => {
            if (alive) setError(message(err));
          }),
      250,
    );
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [workerSearch]);
  useEffect(() => {
    let alive = true;
    setWorkerLedger(null);
    if (adjustment.workerId)
      walletService
        .worker(adjustment.workerId, ledgerPage)
        .then((result) => {
          if (alive) setWorkerLedger(result);
        })
        .catch((err) => {
          if (alive) setError(message(err));
        });
    return () => {
      alive = false;
    };
  }, [adjustment.workerId, ledgerPage, data]);
  useEffect(() => {
    if (showAccount) void loadBanks();
  }, [showAccount, loadBanks]);
  const mutate = async (action) => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError("");
    setNotice("");
    try {
      await action();
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      lock.current = false;
      setPending(false);
    }
  };
  const addAccount = (event) => {
    event.preventDefault();
    if (!banks.some((bank) => bank.code === account.bankCode)) {
      setError("Vui lòng chọn ngân hàng từ danh sách đang hoạt động.");
      return;
    }
    void mutate(async () => {
      await walletService.addAccount(account);
      setShowAccount(false);
      setAccount({
        bankName: "",
        bankCode: "",
        accountNumber: "",
        holderName: "",
      });
      setNotice("Đã thêm tài khoản nhận tiền FixGo.");
    });
  };
  const submitReview = (event) => {
    event.preventDefault();
    const payload = {
      status: review.status,
      note: review.note,
      ...(review.bankTransferRef?.trim()
        ? { bankTransferRef: review.bankTransferRef.trim() }
        : {}),
    };
    void mutate(async () => {
      await walletService.review(selected.id, payload);
      setSelected(null);
      setRevealed(null);
      setNotice(
        "Đã ghi nhận đối soát. Số dư ví được cập nhật theo kết quả duyệt.",
      );
    });
  };
  const submitAdjustment = (event) => {
    event.preventDefault();
    const body = { ...adjustment, amount: Number(adjustment.amount) };
    const signature = JSON.stringify(body);
    if (request.current?.signature !== signature)
      request.current = { signature, id: crypto.randomUUID() };
    void mutate(async () => {
      await walletService.adjust({
        ...body,
        clientRequestId: request.current.id,
      });
      request.current = null;
      setAdjustment({ ...body, amount: "", note: "" });
      setNotice("Đã ghi sổ điều chỉnh ví.");
    });
  };
  const savePolicy = (event) => {
    event.preventDefault();
    const minimumBalance = Number(policyAmount);
    if (
      !/^\d+$/.test(policyAmount) ||
      !Number.isSafeInteger(minimumBalance) ||
      minimumBalance > 100000000
    ) {
      setError("Nhập số nguyên từ 0 đến 100.000.000đ.");
      return;
    }
    void mutate(async () => {
      await walletService.updatePolicy({ minimumBalance });
      setShowPolicy(false);
      setNotice("Đã cập nhật ngưỡng số dư để nhận đơn.");
    });
  };
  const activeAccounts = data?.accounts.filter((bank) => bank.isActive) || [];
  const selectedCount = data?.pagination.total || 0;
  const visibleRequests = (data?.requests || []).filter((req) => {
    if (tab === "deposits") return req.kind === "DEPOSIT";
    if (tab === "withdrawals") return req.kind === "WITHDRAW";
    return true;
  });
  const showReview = (req) => {
    setSelected(req);
    setReview({ status: "APPROVED", note: "", bankTransferRef: "" });
    setRevealed(null);
  };
  const copyAccount = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Đã sao chép số tài khoản.");
    } catch (_) {
      setError("Chưa sao chép được. Bạn có thể chọn số tài khoản để sao chép.");
    }
  };
  return (
    <div
      id="payments-wallet-page"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain text-slate-900 dark:text-slate-100 [scrollbar-width:thin]"
    >
      <div className="mx-auto w-full max-w-[1560px] space-y-6 p-1 pb-8 sm:p-3 sm:pb-8">
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-600 dark:text-sky-400">
              Vận hành tài chính
            </p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
              Thanh toán & ví thợ
              <span className="ml-3 inline-block h-2 w-2 rounded-full bg-emerald-400 align-middle" />
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Theo dõi dòng tiền. Đối soát rõ ràng. Quản lý số dư tập trung.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading || pending}
              className={secondary}
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Làm mới
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setShowAccount(true)}
              className={primary}
            >
              <Plus size={17} />
              Thêm tài khoản
            </button>
          </div>
        </header>
        {error && !selected && !showAccount && !showPolicy ? (
          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-300"
          >
            {error}
          </div>
        ) : null}
        {notice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"
          >
            <Check size={17} />
            {notice}
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              label: statusName[status],
              value: data ? selectedCount.toLocaleString("vi-VN") : "—",
              note: "Yêu cầu trong bộ lọc hiện tại",
              icon: Clock3,
              tone: "text-amber-500 bg-amber-500/10",
            },
            {
              label: "Tài khoản nhận tiền",
              value: data
                ? String(activeAccounts.length).padStart(2, "0")
                : "—",
              note: "Đang hiển thị trên ứng dụng thợ",
              icon: Landmark,
              tone: "text-sky-500 bg-sky-500/10",
            },
            {
              label: "Ngưỡng nhận việc",
              value: data?.walletPolicy
                ? `> ${money(data.walletPolicy.minimumBalance)}`
                : "—",
              configure: true,
              note: "Số dư tối thiểu để nhận đơn mới",
              icon: ShieldCheck,
              tone: "text-emerald-500 bg-emerald-500/10",
            },
          ].map((metric) => (
            <div
              key={metric.label}
              className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700/60 dark:bg-[#111c2e] sm:p-5"
            >
              <span className={`rounded-xl p-3 ${metric.tone}`}>
                <metric.icon size={21} />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {metric.label}
                  {metric.configure ? (
                    <button
                      type="button"
                      aria-label="Cấu hình ngưỡng nhận việc"
                      disabled={loading || pending || !data?.walletPolicy}
                      onClick={() => {
                        setPolicyAmount(
                          String(data.walletPolicy.minimumBalance),
                        );
                        setError("");
                        setShowPolicy(true);
                      }}
                      className="ml-2 inline-flex items-center gap-1 rounded-md border border-sky-500/20 bg-sky-500/10 px-2 py-1 text-[10px] font-semibold text-sky-600 transition hover:bg-sky-500/20 disabled:opacity-40 dark:text-sky-300"
                    >
                      <PencilLine size={12} /> Cấu hình
                    </button>
                  ) : null}
                </p>
                <p className="my-1 text-2xl font-bold tracking-tight tabular-nums">
                  {metric.value}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {metric.note}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-5">
            <nav
              aria-label="Chức năng ví"
              className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700/60 dark:bg-slate-900/70"
            >
              {[
                { key: "overview", label: "Tổng quan", icon: Landmark },
                { key: "payments", label: "Giao dịch đơn", icon: ArrowUpRight },
                { key: "requests", label: "Đối soát nạp / rút", icon: ArrowDownLeft },
                { key: "deposits", label: "Yêu cầu nạp tiền", icon: ArrowDownLeft },
                { key: "withdrawals", label: "Yêu cầu rút tiền", icon: ArrowUpRight },
                { key: "wallets", label: "Ví & điều chỉnh", icon: Wallet },
                { key: "ledger", label: "Sổ giao dịch", icon: Settings2 },
                { key: "reconciliation", label: "Đối soát ledger", icon: ShieldCheck },
              ].map((item) => (
                <button
                  type="button"
                  key={item.key}
                  aria-pressed={tab === item.key}
                  onClick={() => setTab(item.key)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${tab === item.key ? "bg-white text-sky-600 shadow-sm dark:bg-slate-700/70 dark:text-sky-300" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}
                >
                  <item.icon size={15} />
                  {item.label}
                </button>
              ))}
            </nav>
            {tab === "overview" ? (
              <FinanceOverviewTab walletPolicy={data?.walletPolicy} />
            ) : tab === "payments" ? (
              <OrderPaymentsTab />
            ) : tab === "ledger" ? (
              <GlobalLedgerTab />
            ) : tab === "reconciliation" ? (
              <ReconciliationTab />
            ) : ["requests", "deposits", "withdrawals"].includes(tab) ? (
              <section className={panel + " !p-0 overflow-hidden"}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-700/60">
                  <div>
                    <h2 className="text-base font-bold">Yêu cầu giao dịch</h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Kiểm tra chuyển khoản trước khi cập nhật số dư.
                    </p>
                  </div>
                  <select
                    aria-label="Lọc trạng thái yêu cầu"
                    className={input + " !w-auto !py-2"}
                    value={status}
                    disabled={pending}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setPage(1);
                    }}
                  >
                    {Object.entries(statusName).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                {loading ? (
                  <div className="space-y-3 p-5" aria-label="Đang tải yêu cầu">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                ) : visibleRequests.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-slate-50/80 text-[10px] uppercase tracking-wider text-slate-400 dark:bg-slate-950/20">
                        <tr>
                          {[
                            "Thợ / giao dịch",
                            "Số tiền",
                            "Tham chiếu",
                            "Trạng thái",
                            "",
                          ].map((heading, i) => (
                            <th className="px-5 py-3 font-semibold" key={i}>
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                        {visibleRequests.map((req) => (
                          <tr
                            key={req.id}
                            className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${req.kind === "DEPOSIT" ? "bg-emerald-500/10 text-emerald-500" : "bg-violet-500/10 text-violet-500"}`}
                                >
                                  {req.kind === "DEPOSIT" ? (
                                    <ArrowDownLeft size={17} />
                                  ) : (
                                    <ArrowUpRight size={17} />
                                  )}
                                </span>
                                <div>
                                  <button
                                    type="button"
                                    title="Xem ví và điều chỉnh số dư"
                                    className="text-left font-semibold hover:text-sky-500"
                                    onClick={() => {
                                      setAdjustment({
                                        ...adjustment,
                                        workerId: req.workerId,
                                      });
                                      setLedgerPage(1);
                                      setTab("wallets");
                                    }}
                                  >
                                    {req.worker.fullName ||
                                      req.worker.user.name ||
                                      "Thợ FixGo"}
                                  </button>
                                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    {req.kind === "DEPOSIT"
                                      ? "Nạp ví"
                                      : "Rút ví"}{" "}
                                    · {req.worker.user.phone || "Chưa có SĐT"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <p className="whitespace-nowrap font-bold tabular-nums">
                                {money(req.amount)}
                              </p>
                              <p className="mt-1 whitespace-nowrap text-[11px] text-slate-500">
                                Ví: {money(req.worker.workerWallet?.balance)}
                              </p>
                            </td>
                            <td className="max-w-[200px] px-5 py-4">
                              <p
                                className="select-all truncate font-mono text-[11px]"
                                title={req.transferCode}
                              >
                                {req.transferCode}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                                {new Date(req.createdAt).toLocaleString(
                                  "vi-VN",
                                )}
                              </p>
                              {req.reviewNote ? (
                                <p
                                  className="mt-1 truncate text-[11px] text-slate-500"
                                  title={req.reviewNote}
                                >
                                  {req.reviewNote}
                                </p>
                              ) : null}
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold ${req.status === "PENDING" ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300" : req.status === "APPROVED" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"}`}
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                {statusName[req.status]}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              {req.status === "PENDING" ? (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 rounded-lg bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 disabled:opacity-50 dark:text-sky-300"
                                  disabled={pending}
                                  onClick={() => showReview(req)}
                                >
                                  Đối soát
                                  <ChevronRight size={13} />
                                </button>
                              ) : (
                                <span className="text-xs text-slate-500">
                                  {req.bankTransferRef || "—"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex min-h-[300px] flex-col items-center justify-center px-5 py-12 text-center">
                    <span className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-400 dark:border-slate-700 dark:bg-slate-800/70">
                      <Inbox size={30} strokeWidth={1.4} />
                    </span>
                    <h3 className="font-semibold">
                      Chưa có yêu cầu{" "}
                      {status === "PENDING"
                        ? "cần đối soát"
                        : "ở trạng thái này"}
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                      Yêu cầu nạp và rút từ ứng dụng thợ sẽ xuất hiện tại đây để
                      bạn kiểm tra và xử lý.
                    </p>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 dark:border-slate-700/60">
                  <p className="text-[11px] text-slate-500">
                    {loading
                      ? "Đang cập nhật…"
                      : `${selectedCount} yêu cầu · Trang ${page}/${Math.max(1, data?.pagination.totalPages || 0)}`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={secondary + " !px-3 !py-1.5 !text-xs"}
                      disabled={loading || pending || page <= 1}
                      onClick={() => setPage(page - 1)}
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      className={secondary + " !px-3 !py-1.5 !text-xs"}
                      disabled={
                        loading ||
                        pending ||
                        page >= (data?.pagination.totalPages || 0)
                      }
                      onClick={() => setPage(page + 1)}
                    >
                      Sau
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section className={panel + " space-y-5"}>
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-sky-500/10 p-2.5 text-sky-500">
                    <Settings2 size={21} />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      Quản lý số dư
                    </p>
                    <h2 className="text-lg font-bold">
                      Thưởng / thu phí ví thợ
                    </h2>
                  </div>
                </div>
                <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                  Mỗi điều chỉnh lưu người thực hiện, lý do, số dư trước và sau.
                  Phí đơn hàng được trừ tự động khi khách xác nhận đã trả tiền.
                </p>
                <form
                  onSubmit={submitAdjustment}
                  className="grid gap-3 md:grid-cols-2"
                >
                  <div className="space-y-2">
                    <label className="space-y-1 text-sm">
                      Tìm thợ theo tên / số điện thoại
                      <input
                        value={workerSearch}
                        disabled={pending}
                        onChange={(e) => setWorkerSearch(e.target.value)}
                        className={input}
                        placeholder="Tìm thợ…"
                      />
                    </label>
                    <select
                      aria-label="Chọn thợ quản lý ví"
                      required
                      disabled={pending}
                      value={adjustment.workerId}
                      className={input}
                      onChange={(e) => {
                        setAdjustment({
                          ...adjustment,
                          workerId: e.target.value,
                        });
                        setLedgerPage(1);
                      }}
                    >
                      <option value="">Chọn thợ</option>
                      {adjustment.workerId &&
                      !workers.some((w) => w.id === adjustment.workerId) ? (
                        <option value={adjustment.workerId}>
                          {workerLedger?.worker.fullName ||
                            workerLedger?.worker.user.name ||
                            "Thợ đã chọn từ yêu cầu"}
                        </option>
                      ) : null}
                      {workers.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.fullName || w.user.name || "Thợ FixGo"} ·{" "}
                          {w.user.phone || ""} · Ví{" "}
                          {money(w.workerWallet?.balance)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="space-y-1 text-sm">
                    Loại điều chỉnh
                    <select
                      value={adjustment.kind}
                      disabled={pending}
                      onChange={(e) =>
                        setAdjustment({ ...adjustment, kind: e.target.value })
                      }
                      className={input}
                    >
                      <option value="BONUS">Cộng thưởng</option>
                      <option value="FEE">Thu phí</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-sm">
                    Số tiền VND
                    <input
                      type="number"
                      required
                      min="1"
                      max="100000000"
                      step="1"
                      disabled={pending}
                      value={adjustment.amount}
                      onChange={(e) =>
                        setAdjustment({ ...adjustment, amount: e.target.value })
                      }
                      className={input}
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    Lý do
                    <input
                      required
                      minLength={5}
                      maxLength={500}
                      disabled={pending}
                      value={adjustment.note}
                      onChange={(e) =>
                        setAdjustment({ ...adjustment, note: e.target.value })
                      }
                      className={input}
                    />
                  </label>
                  <button
                    disabled={pending}
                    className={primary + " md:col-span-2"}
                  >
                    Ghi nhận{" "}
                    {adjustment.kind === "BONUS" ? "thưởng" : "thu phí"} ví
                  </button>
                </form>
                {workerLedger ? (
                  <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                    <h3 className="font-semibold">
                      Lịch sử ví ·{" "}
                      {workerLedger.worker.fullName ||
                        workerLedger.worker.user.name}{" "}
                      · Số dư {money(workerLedger.worker.workerWallet?.balance)}
                    </h3>
                    {workerLedger.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex justify-between gap-4 rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800"
                      >
                        <div>
                          <p>{tx.description || tx.type}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(tx.createdAt).toLocaleString("vi-VN")} ·{" "}
                            {tx.actorId ? `Người ghi nhận: ${tx.actorId}` : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <strong
                            className={
                              Number(tx.amount) >= 0
                                ? "text-emerald-500"
                                : "text-amber-500"
                            }
                          >
                            {Number(tx.amount) > 0 ? "+" : ""}
                            {money(tx.amount)}
                          </strong>
                          <p className="text-xs text-slate-500">
                            {money(tx.balanceBefore)} → {money(tx.balanceAfter)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {!workerLedger.transactions.length ? (
                      <p className="text-sm text-slate-500">
                        Chưa có giao dịch ví.
                      </p>
                    ) : null}
                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        className={secondary}
                        disabled={ledgerPage <= 1}
                        onClick={() => setLedgerPage(ledgerPage - 1)}
                      >
                        Trang trước
                      </button>
                      <button
                        type="button"
                        className={secondary}
                        disabled={
                          ledgerPage >= workerLedger.pagination.totalPages
                        }
                        onClick={() => setLedgerPage(ledgerPage + 1)}
                      >
                        Trang sau
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
            )}
            <p className="flex items-center gap-2 px-1 text-[11px] leading-5 text-slate-400">
              <ShieldCheck size={14} className="shrink-0" />
              Mỗi thay đổi số dư đều được lưu lịch sử để đối chiếu.
            </p>
          </div>
          <aside className="min-w-0 space-y-5">
            <section className={panel + " space-y-4"}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Landmark size={18} className="text-sky-500" />
                  <h2 className="text-sm font-bold">Tài khoản FixGo</h2>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {data?.accounts.length || 0} tài khoản
                </span>
              </div>
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                Ngân hàng nhận tiền nạp ví từ thợ.
              </p>
              {loading && !data ? (
                <div className="h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ) : data?.accounts.length ? (
                <div className="max-h-[480px] space-y-3 overflow-y-auto">
                  {data.accounts.map((bank) => (
                    <article
                      key={bank.id}
                      className="relative rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 dark:border-slate-700/80 dark:from-[#1c2c45] dark:to-[#152138]"
                    >
                      <div className="mb-5 flex items-center justify-between">
                        <span className="rounded-lg border border-slate-300/70 bg-white/50 px-2.5 py-1 text-xs font-extrabold tracking-wide dark:border-slate-600 dark:bg-white/5">
                          {bank.bankCode}
                        </span>
                        <span
                          className={`flex items-center gap-1.5 text-[10px] font-medium ${bank.isActive ? "text-emerald-600 dark:text-emerald-300" : "text-slate-400"}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${bank.isActive ? "bg-emerald-400" : "bg-slate-400"}`}
                          />
                          {bank.isActive ? "Đang nhận tiền" : "Đã tắt"}
                        </span>
                      </div>
                      <p
                        className="truncate text-[11px] text-slate-500 dark:text-slate-400"
                        title={bank.bankName}
                      >
                        {bank.bankName}
                      </p>
                      <div className="my-2 flex items-center justify-between gap-2">
                        <p className="select-all break-all font-mono text-xl font-semibold tracking-wide">
                          {bank.accountNumber}
                        </p>
                        <button
                          type="button"
                          aria-label={`Sao chép số tài khoản ${bank.accountNumber}`}
                          onClick={() => copyAccount(bank.accountNumber)}
                          className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-200/50 hover:text-sky-500 dark:hover:bg-white/5"
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                        <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                          {bank.holderName}
                        </p>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() =>
                            mutate(() =>
                              walletService.setAccount(bank.id, !bank.isActive),
                            )
                          }
                          className="shrink-0 text-[10px] font-medium text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-sky-500 disabled:opacity-40 dark:text-slate-400"
                        >
                          {bank.isActive ? "Tắt nhận tiền" : "Bật nhận tiền"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-7 text-center dark:border-slate-700">
                  <Landmark size={26} className="mx-auto mb-3 text-slate-400" />
                  <p className="text-sm font-medium">
                    Chưa có tài khoản nhận tiền
                  </p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Thêm tài khoản để thợ có thể nạp ví.
                  </p>
                </div>
              )}
            </section>
            <section className="rounded-2xl border border-sky-200/70 bg-sky-50/60 p-5 dark:border-sky-800/40 dark:bg-sky-950/20">
              <div className="mb-4 flex items-center gap-2 text-sky-700 dark:text-sky-300">
                <ShieldCheck size={17} />
                <h2 className="text-sm font-bold">Đối soát an toàn</h2>
              </div>
              <ol className="space-y-4">
                {[
                  [
                    "01",
                    "Kiểm tra giao dịch",
                    "Đối chiếu số tiền và nội dung trên sao kê.",
                  ],
                  [
                    "02",
                    "Ghi nhận kết quả",
                    "Chọn kết quả và nhập lý do duyệt hoặc từ chối.",
                  ],
                  [
                    "03",
                    "Cập nhật ví thợ",
                    "Số dư được cập nhật sau khi xác nhận.",
                  ],
                ].map(([number, title, description]) => (
                  <li key={number} className="flex gap-3">
                    <span className="pt-0.5 font-mono text-[10px] text-sky-500/70">
                      {number}
                    </span>
                    <div>
                      <p className="text-xs font-semibold">{title}</p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                        {description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </div>
      {showPolicy ? (
        <WalletDialog
          title="Cấu hình ngưỡng nhận việc"
          subtitle="Áp dụng chung cho tất cả thợ trên FixGo."
          busy={pending}
          onClose={() => setShowPolicy(false)}
        >
          <form onSubmit={savePolicy} className="space-y-4">
            <label className="block space-y-2 text-sm font-semibold">
              Mức số dư tối thiểu (VND)
              <input
                autoFocus
                type="number"
                min="0"
                max="100000000"
                step="1"
                required
                value={policyAmount}
                disabled={pending}
                onChange={(event) => setPolicyAmount(event.target.value)}
                className={input}
              />
            </label>
            <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Số dư ví phải <strong>lớn hơn</strong> {money(policyAmount)} để
              bật nhận việc và nhận đơn mới. Khi rút tiền, ví phải giữ lại ít
              nhất mức này.
            </div>
            <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
              Thay đổi không trừ tiền ví và không hủy các đơn thợ đã nhận. Mức
              mới được áp dụng ở lần kiểm tra điều kiện tiếp theo.
            </p>
            {error ? (
              <p role="alert" className="text-sm text-red-500">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-700/60">
              <button
                type="button"
                disabled={pending}
                onClick={() => setShowPolicy(false)}
                className={secondary}
              >
                Hủy
              </button>
              <button disabled={pending} className={primary}>
                {pending ? "Đang lưu…" : "Lưu ngưỡng nhận việc"}
              </button>
            </div>
          </form>
        </WalletDialog>
      ) : null}
      {showAccount ? (
        <WalletDialog
          title="Thêm tài khoản nhận tiền"
          subtitle="Tài khoản này sẽ xuất hiện trên app thợ để nạp ví FixGo."
          busy={pending}
          onClose={() => setShowAccount(false)}
        >
          <form onSubmit={addAccount} className="grid gap-4 sm:grid-cols-2">
            <BankCombobox
              banks={banks}
              value={account.bankCode}
              disabled={pending || !!bankError}
              loading={bankLoading}
              onChange={(bank) =>
                setAccount({
                  ...account,
                  bankName: bank?.name || "",
                  bankCode: bank?.code || "",
                })
              }
            />
            {account.bankCode ? (
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400 sm:col-span-2">
                {account.bankName} · Mã ngân hàng:{" "}
                <strong>{account.bankCode}</strong>
              </p>
            ) : null}
            {bankError ? (
              <div
                role="alert"
                className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500 sm:col-span-2"
              >
                Chưa tải được danh sách ngân hàng.{" "}
                <button type="button" onClick={loadBanks} className="underline">
                  Thử lại
                </button>
              </div>
            ) : null}
            {[
              ["accountNumber", "Số tài khoản"],
              ["holderName", "Tên chủ tài khoản"],
            ].map(([key, label]) => (
              <label
                key={key}
                className="space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400"
              >
                <span>{label}</span>
                <input
                  required
                  maxLength={key === "accountNumber" ? 30 : 100}
                  pattern={key === "accountNumber" ? "[0-9]{5,30}" : undefined}
                  disabled={pending}
                  className={input}
                  value={account[key]}
                  placeholder={
                    key === "accountNumber"
                      ? "Nhập số tài khoản"
                      : "Tên trên tài khoản ngân hàng"
                  }
                  onChange={(event) =>
                    setAccount({ ...account, [key]: event.target.value })
                  }
                />
              </label>
            ))}
            {error ? (
              <p role="alert" className="text-sm text-red-500 sm:col-span-2">
                {error}
              </p>
            ) : null}
            <div className="mt-1 flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-700/60 sm:col-span-2">
              <button
                type="button"
                disabled={pending}
                className={secondary}
                onClick={() => setShowAccount(false)}
              >
                Hủy
              </button>
              <button
                disabled={
                  pending || bankLoading || !!bankError || !account.bankCode
                }
                className={primary}
              >
                {pending ? "Đang lưu…" : "Lưu tài khoản nhận tiền"}
                <ArrowUpRight size={15} />
              </button>
            </div>
          </form>
        </WalletDialog>
      ) : null}
      {selected ? (
        <WalletDialog
          title={
            selected.kind === "DEPOSIT"
              ? "Đối soát tiền nạp đã nhận"
              : "Đối soát tiền rút đã chuyển"
          }
          subtitle={`Yêu cầu ${selected.transferCode}`}
          busy={pending}
          onClose={() => setSelected(null)}
        >
          <form onSubmit={submitReview} className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <p className="text-xs text-slate-500">
                {selected.worker.fullName || selected.worker.user.name} ·{" "}
                {selected.kind === "DEPOSIT" ? "Nạp ví" : "Rút ví"}
              </p>
              <p className="my-2 text-3xl font-bold tracking-tight tabular-nums">
                {money(selected.amount)}
              </p>
              <p className="select-all font-mono text-xs text-slate-500">
                {selected.transferCode}
              </p>
              {selected.platformBankAccount ? (
                <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-6 dark:border-slate-700">
                  {selected.platformBankAccount.bankName}
                  <br />
                  <span className="select-all font-mono">
                    {selected.platformBankAccount.accountNumber}
                  </span>
                </p>
              ) : null}
            </div>
            <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-6 text-amber-700 dark:text-amber-300">
              Chỉ duyệt sau khi đã kiểm tra giao dịch thực tế trên ngân hàng.
              Nút duyệt không tự chuyển tiền ngân hàng.
            </p>
            {selected.kind === "WITHDRAW" ? (
              <>
                <button
                  type="button"
                  disabled={pending}
                  className={secondary}
                  onClick={() =>
                    mutate(async () =>
                      setRevealed(await walletService.reveal(selected.id)),
                    )
                  }
                >
                  Xem tài khoản nhận tiền
                </button>
                {revealed ? (
                  <div className="rounded-xl bg-slate-100 p-4 text-sm dark:bg-slate-800">
                    <p>{revealed.bankName}</p>
                    <p className="my-2 select-all font-mono text-lg">
                      {revealed.accountNumber}
                    </p>
                    <p>{revealed.holderName}</p>
                  </div>
                ) : null}
              </>
            ) : null}
            <label className="block space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kết quả
              <select
                disabled={pending}
                value={review.status}
                onChange={(event) =>
                  setReview({ ...review, status: event.target.value })
                }
                className={input}
              >
                <option value="APPROVED">
                  Duyệt — giao dịch ngân hàng đã xác nhận
                </option>
                <option value="REJECTED">Từ chối yêu cầu</option>
              </select>
            </label>
            <label className="block space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Mã giao dịch ngân hàng (chứng từ sao kê)
              <input
                type="text"
                maxLength={100}
                disabled={pending}
                value={review.bankTransferRef || ""}
                onChange={(event) =>
                  setReview({ ...review, bankTransferRef: event.target.value })
                }
                className={input}
                placeholder="VD: FT263450019283 (khuyến nghị nhập khi duyệt)"
              />
            </label>
            <label className="block space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Ghi chú / lý do
              <textarea
                required
                minLength={5}
                maxLength={500}
                disabled={pending}
                value={review.note}
                onChange={(event) =>
                  setReview({ ...review, note: event.target.value })
                }
                className={input + " min-h-20 resize-y"}
                placeholder="Nội dung đối soát hoặc lý do từ chối…"
              />
            </label>
            {error ? (
              <p role="alert" className="text-sm text-red-500">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-700/60">
              <button
                type="button"
                disabled={pending}
                className={secondary}
                onClick={() => setSelected(null)}
              >
                Quay lại
              </button>
              <button disabled={pending} className={primary}>
                {pending ? "Đang ghi nhận…" : "Xác nhận kết quả đối soát"}
              </button>
            </div>
          </form>
        </WalletDialog>
      ) : null}
    </div>
  );
}
