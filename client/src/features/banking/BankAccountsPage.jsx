import React, { useCallback, useEffect, useRef, useState } from "react";
import { Landmark, X, Eye } from "lucide-react";
import {
  bankingService as api,
  bankingError,
  bankStatusLabels,
} from "./bankingService";

const panel = "rounded-2xl border border-border bg-surface p-5 space-y-4";
const field =
  "w-full rounded-lg border border-control-border bg-canvas p-3 text-text disabled:opacity-50";
const primary =
  "rounded-lg bg-emerald-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-40";
const secondary =
  "rounded-lg border border-control-border px-4 py-3 text-text disabled:opacity-40";
const when = (value) => (value ? new Date(value).toLocaleString("vi-VN") : "—");
const emptyBank = { code: "", name: "", lengths: "", isActive: true };

function ReviewPanel({ id, onClose, onReviewed }) {
  const [evidence, setEvidence] = useState(null),
    [note, setNote] = useState("");
  const [data, setData] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [fullNumber, setFullNumber] = useState(""),
    [reason, setReason] = useState(""),
    [checked, setChecked] = useState(false),
    [busy, setBusy] = useState(false);
  const active = useRef(true),
    lock = useRef(false),
    timer = useRef(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api.detail(id);
      if (active.current) setData(result);
    } catch (err) {
      if (active.current) setError(bankingError(err));
    } finally {
      if (active.current) setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    active.current = true;
    void load();
    return () => {
      active.current = false;
      clearTimeout(timer.current);
    };
  }, [load]);
  const reveal = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api.reveal(id);
      if (active.current) {
        setFullNumber(result.accountNumber);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setFullNumber(""), 60000);
      }
    } catch (err) {
      if (active.current) setError(bankingError(err));
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  };
  const review = async (decision) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await api.review(id, {
        decision,
        expectedRevision: data.revision,
        ...(decision === "VERIFIED"
          ? { ownershipConfirmed: checked, evidenceReviewNote: note.trim() }
          : { reason: reason.trim() }),
      });
      if (active.current) {
        setFullNumber("");
        setChecked(false);
        await load();
        onReviewed();
      }
    } catch (err) {
      if (active.current) {
        setError(bankingError(err));
        if (err.response?.status === 409) {
          setData(null);
        }
      }
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  };
  return (
    <section className={panel} aria-label="Xét duyệt tài khoản ngân hàng">
      <div className="flex justify-between gap-4">
        <h2 className="text-lg font-semibold">Đối soát tài khoản</h2>
        <button aria-label="Đóng chi tiết" onClick={onClose} className="p-2">
          <X />
        </button>
      </div>
      {loading ? (
        <div
          className="h-40 animate-pulse rounded-lg bg-surface-muted"
          aria-label="Đang tải chi tiết"
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      ) : null}
      {!loading && !data ? (
        <button className={secondary} onClick={load}>
          Tải lại chi tiết
        </button>
      ) : null}
      {!loading && data ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-text-muted">Họ tên hồ sơ hiện tại</dt>
              <dd>{data.workerName}</dd>
            </div>
            <div>
              <dt className="text-text-muted">Tên chủ tài khoản khai báo</dt>
              <dd>{data.version.holderName}</dd>
            </div>
            <div>
              <dt className="text-text-muted">Ngân hàng</dt>
              <dd>
                {data.version.bankName} ({data.version.bankCode})
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">Số tài khoản</dt>
              <dd className="break-all">
                {fullNumber || data.version.maskedAccountNumber}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">Trạng thái</dt>
              <dd>{bankStatusLabels[data.version.status]}</dd>
            </div>
            <div>
              <dt className="text-text-muted">Cập nhật</dt>
              <dd>{when(data.version.updatedAt)}</dd>
            </div>
          </dl>
          <button
            className={secondary}
            disabled={busy}
            onClick={fullNumber ? () => setFullNumber("") : reveal}
          >
            <Eye className="mr-2 inline h-4 w-4" />
            {fullNumber ? "Ẩn số tài khoản" : "Xem số tài khoản để đối soát"}
          </button>
          <div className="rounded-lg border border-border p-4 space-y-3">
            <h3 className="font-semibold">Bằng chứng sở hữu</h3>
            {data.version.evidenceId ? (
              <button
                className={secondary}
                disabled={busy}
                onClick={async () => {
                  setError("");
                  try {
                    const result = await api.evidence(data.version.evidenceId);
                    if (active.current) setEvidence(result.url);
                  } catch (err) {
                    if (active.current) setError(bankingError(err));
                  }
                }}
              >
                Mở bằng chứng riêng tư
              </button>
            ) : (
              <p className="text-warning">
                Thiếu bằng chứng đáng tin cậy: không được duyệt xác minh.
              </p>
            )}
            {evidence ? (
              <>
                <img
                  src={evidence}
                  alt="Bằng chứng sở hữu tài khoản"
                  className="max-h-96 max-w-full object-contain"
                />
                <button className={secondary} onClick={() => setEvidence(null)}>
                  Đóng bằng chứng
                </button>
              </>
            ) : null}
            <label className="block">
              Ghi chú đối soát bằng chứng
              <textarea
                aria-label="Ghi chú đối soát bằng chứng"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                minLength={10}
                maxLength={500}
                disabled={busy}
                className={field}
              />
            </label>
            <p className="text-sm text-text-muted">
              Xác minh thủ công theo bằng chứng, không phải ngân hàng tự xác
              nhận. Không ghi đầy đủ số tài khoản vào ghi chú.
            </p>
          </div>
          <p className="text-sm text-text-muted">
            Mỗi lần xem số đầy đủ được ghi lịch sử truy cập; tự ẩn sau 60 giây.
            OTP xác nhận thao tác của thợ, không xác minh chủ tài khoản ngân
            hàng.
          </p>
          {data.current ? (
            <p className="rounded-lg bg-surface-muted p-3 text-sm">
              Tài khoản hiện hành: {data.current.bankName} ·{" "}
              {data.current.maskedAccountNumber} · {data.current.holderName}
            </p>
          ) : (
            <p className="text-text-muted">
              Chưa có tài khoản hiện hành được xác minh.
            </p>
          )}
          {data.version.rejectionReason ? (
            <p className="text-warning">
              Lý do cần bổ sung: {data.version.rejectionReason}
            </p>
          ) : null}
          {data.isLatest && data.version.status === "PENDING" ? (
            <>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                  disabled={busy}
                  className="mt-1"
                />
                <span>
                  Tôi đã đối soát thủ công ngân hàng, số tài khoản và chủ tài
                  khoản với hồ sơ thợ.
                </span>
              </label>
              <label className="block">
                Lý do cần bổ sung
                <textarea
                  aria-label="Lý do cần bổ sung"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={500}
                  disabled={busy}
                  className={`${field} mt-2`}
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  className={primary}
                  disabled={
                    busy ||
                    !checked ||
                    !data.version.evidenceId ||
                    note.trim().length < 10
                  }
                  onClick={() => review("VERIFIED")}
                >
                  Xác minh và duyệt
                </button>
                <button
                  className={secondary}
                  disabled={busy || !reason.trim()}
                  onClick={() => review("REJECTED")}
                >
                  Yêu cầu bổ sung
                </button>
              </div>
            </>
          ) : (
            <p className="text-text-muted">
              Phiên bản này đã được xử lý hoặc được thay bằng bản mới.
            </p>
          )}
          <h3 className="font-semibold">Lịch sử phiên bản</h3>
          <ul className="space-y-2 text-sm text-text-secondary">
            {data.audits.map((item, index) => (
              <li key={index}>
                {when(item.createdAt)} ·{" "}
                {{
                  SUBMITTED: "Đã gửi thông tin",
                  VERIFIED: "Đã duyệt",
                  REJECTED: "Yêu cầu bổ sung",
                  SUPERSEDED: "Đã thay bằng bản mới",
                  REVEALED: "Admin xem số tài khoản",
                }[item.action] || item.action}
                {item.reason ? ` · ${item.reason}` : ""}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
function Catalog() {
  const [items, setItems] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null),
    [form, setForm] = useState(emptyBank),
    [busy, setBusy] = useState(false);
  const active = useRef(true),
    lock = useRef(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await api.catalog();
      if (active.current) setItems(rows);
    } catch (err) {
      if (active.current) setError(bankingError(err));
    } finally {
      if (active.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    active.current = true;
    void load();
    return () => {
      active.current = false;
    };
  }, [load]);
  const save = async (event) => {
    event.preventDefault();
    if (lock.current) return;
    const lengths = form.lengths.trim()
      ? form.lengths.split(",").map((value) => Number(value.trim()))
      : [];
    if (
      lengths.some(
        (length) => !Number.isInteger(length) || length < 6 || length > 32,
      )
    ) {
      setError(
        "Độ dài tài khoản phải là các số nguyên từ 6 đến 32, phân cách bằng dấu phẩy.",
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.saveBank(editing, {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        isActive: form.isActive,
        accountLengths: [...new Set(lengths)],
      });
      if (active.current) {
        setForm(emptyBank);
        setEditing(null);
        await load();
        setNotice("Đã lưu danh mục ngân hàng.");
      }
    } catch (err) {
      if (active.current) setError(bankingError(err));
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  };
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className={panel}>
        <h2 className="text-lg font-semibold">Danh mục ngân hàng</h2>
        {loading ? (
          <div className="h-32 animate-pulse rounded-lg bg-surface-muted" />
        ) : !items.length ? (
          <p className="text-text-muted">
            Chưa cấu hình ngân hàng. Thêm ngân hàng thực tế được FixGo hỗ trợ để
            thợ có thể lựa chọn.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-border pb-3"
              >
                <div>
                  <p>
                    {item.name} · {item.code}
                  </p>
                  <p className="text-sm text-text-muted">
                    {item.isActive ? "Đang hỗ trợ" : "Ngừng hỗ trợ"} ·{" "}
                    {item.accountLengths.length
                      ? `${item.accountLengths.join(", ")} chữ số`
                      : "Chưa có quy tắc độ dài riêng"}
                  </p>
                </div>
                <button
                  className={secondary}
                  disabled={busy}
                  onClick={() => {
                    setEditing(item.id);
                    setForm({
                      code: item.code,
                      name: item.name,
                      isActive: item.isActive,
                      lengths: item.accountLengths.join(", "),
                    });
                  }}
                >
                  Sửa
                </button>
              </li>
            ))}
          </ul>
        )}
        <button className={secondary} disabled={busy} onClick={load}>
          Tải lại danh mục
        </button>
      </section>
      <form className={panel} onSubmit={save}>
        <h2 className="text-lg font-semibold">
          {editing ? "Cập nhật ngân hàng" : "Thêm ngân hàng"}
        </h2>
        <label className="block">
          Mã ngân hàng
          <input
            aria-label="Mã ngân hàng"
            required
            maxLength={20}
            pattern="[A-Za-z0-9_-]{2,20}"
            value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value })}
            disabled={busy}
            className={`${field} mt-2`}
          />
        </label>
        <label className="block">
          Tên ngân hàng
          <input
            aria-label="Tên ngân hàng"
            required
            maxLength={120}
            minLength={2}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            disabled={busy}
            className={`${field} mt-2`}
          />
        </label>
        <label className="block">
          Độ dài số tài khoản được chấp nhận
          <input
            aria-label="Độ dài số tài khoản"
            placeholder="Để trống nếu chưa có quy tắc; hoặc 10, 12"
            value={form.lengths}
            onChange={(event) =>
              setForm({ ...form, lengths: event.target.value })
            }
            disabled={busy}
            className={`${field} mt-2`}
          />
        </label>
        <p className="text-sm text-text-muted">
          Chỉ nhập quy tắc đã đối chiếu với ngân hàng. Quy tắc định dạng không
          xác minh tài khoản tồn tại hoặc quyền sở hữu.
        </p>
        <label className="flex gap-3">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) =>
              setForm({ ...form, isActive: event.target.checked })
            }
            disabled={busy}
          />
          Đang hỗ trợ
        </label>
        {error ? (
          <p role="alert" className="text-red-300">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="text-success">
            {notice}
          </p>
        ) : null}
        <div className="flex gap-3">
          <button className={primary} disabled={busy}>
            Lưu ngân hàng
          </button>
          {editing ? (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setForm(emptyBank);
              }}
            >
              Hủy chỉnh sửa
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
export default function BankAccountsPage() {
  const [filters, setFilters] = useState({
    search: "",
    bankId: "",
    from: "",
    to: "",
    sort: "newest",
  });
  const [filterBanks, setFilterBanks] = useState([]);
  useEffect(() => {
    let current = true;
    api
      .catalog()
      .then((rows) => {
        if (current) setFilterBanks(rows);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  const [tab, setTab] = useState("reviews"),
    [status, setStatus] = useState("PENDING"),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(null);
  const [data, setData] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const seq = useRef(0);
  const load = useCallback(async () => {
    const request = ++seq.current;
    setLoading(true);
    setError("");
    try {
      const result = await api.reviews(status, page, filters);
      if (request === seq.current) setData(result);
    } catch (err) {
      if (request === seq.current) setError(bankingError(err));
    } finally {
      if (request === seq.current) setLoading(false);
    }
  }, [status, page, filters]);
  useEffect(() => {
    if (tab === "reviews") void load();
    return () => {
      seq.current++;
    };
  }, [tab, load]);
  return (
    <div className="space-y-6 p-4 text-text sm:p-6">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold">
          <Landmark />
          Tài khoản ngân hàng của thợ
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Quản lý ngân hàng và xác minh thông tin nhận thu nhập. Chưa thực hiện
          chuyển khoản hoặc rút tiền.
        </p>
      </header>
      <div className="flex gap-3">
        <button
          className={tab === "reviews" ? primary : secondary}
          onClick={() => setTab("reviews")}
        >
          Xét duyệt tài khoản
        </button>
        <button
          className={tab === "catalog" ? primary : secondary}
          onClick={() => {
            setSelected(null);
            setTab("catalog");
          }}
        >
          Danh mục ngân hàng
        </button>
      </div>
      {tab === "reviews" ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            aria-label="Tìm người thợ hoặc chủ tài khoản"
            placeholder="Tên thợ / chủ tài khoản"
            className={field}
            value={filters.search}
            onChange={(event) => {
              setFilters({ ...filters, search: event.target.value });
              setPage(1);
              setSelected(null);
            }}
          />
          <select
            aria-label="Lọc ngân hàng"
            className={field}
            value={filters.bankId}
            onChange={(event) => {
              setFilters({ ...filters, bankId: event.target.value });
              setPage(1);
              setSelected(null);
            }}
          >
            <option value="">Tất cả ngân hàng</option>
            {filterBanks.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Sắp xếp yêu cầu"
            className={field}
            value={filters.sort}
            onChange={(event) => {
              setFilters({ ...filters, sort: event.target.value });
              setPage(1);
            }}
          >
            <option value="newest">Mới nhất trước</option>
            <option value="oldest">Cũ nhất trước</option>
          </select>
          <label>
            Từ ngày
            <input
              type="date"
              className={field}
              value={filters.from}
              onChange={(event) => {
                setFilters({ ...filters, from: event.target.value });
                setPage(1);
              }}
            />
          </label>
          <label>
            Đến ngày
            <input
              type="date"
              className={field}
              value={filters.to}
              onChange={(event) => {
                setFilters({ ...filters, to: event.target.value });
                setPage(1);
              }}
            />
          </label>
        </div>
      ) : null}
      {tab === "catalog" ? (
        <Catalog />
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Lọc trạng thái ngân hàng"
              className={`${field} max-w-xs`}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
                setSelected(null);
              }}
            >
              {Object.entries({
                PENDING: "Chờ xác minh",
                VERIFIED: "Đã xác minh",
                REJECTED: "Cần bổ sung",
                SUPERSEDED: "Đã thay bằng bản mới",
                ALL: "Tất cả",
              }).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button className={secondary} onClick={load}>
              Tải lại
            </button>
          </div>
          {error ? (
            <p role="alert" className="text-red-300">
              {error}
            </p>
          ) : null}
          {loading ? (
            <div
              aria-label="Đang tải yêu cầu ngân hàng"
              className="h-48 animate-pulse rounded-2xl bg-surface-muted"
            />
          ) : !error && data ? (
            <section className={panel}>
              {!data.items.length ? (
                <p className="text-text-muted">
                  Không có phiên bản tài khoản trong trạng thái này.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="text-sm text-text-muted">
                      <tr>
                        {[
                          "Hồ sơ thợ",
                          "Thông tin nhận tiền",
                          "Trạng thái",
                          "Cập nhật",
                          "",
                        ].map((label, index) => (
                          <th key={index} className="p-3">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((item) => (
                        <tr key={item.id} className="border-t border-border">
                          <td className="p-3">
                            {item.workerName}
                            <div className="text-xs text-text-muted">
                              Phiên bản {item.version}
                            </div>
                          </td>
                          <td className="p-3">
                            {item.bankName} · {item.maskedAccountNumber}
                            <div className="text-sm text-text-muted">
                              {item.holderName}
                            </div>
                          </td>
                          <td className="p-3">
                            {bankStatusLabels[item.status]}
                          </td>
                          <td className="p-3 text-sm">
                            {when(item.updatedAt)}
                          </td>
                          <td className="p-3">
                            <button
                              className={secondary}
                              onClick={() => setSelected(item.id)}
                            >
                              Xem xét
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <button
                  className={secondary}
                  disabled={page <= 1}
                  onClick={() => {
                    setPage(page - 1);
                    setSelected(null);
                  }}
                >
                  Trước
                </button>
                <span>
                  Trang {page} / {Math.max(1, data.totalPages)} · {data.total}{" "}
                  phiên bản
                </span>
                <button
                  className={secondary}
                  disabled={page >= data.totalPages}
                  onClick={() => {
                    setPage(page + 1);
                    setSelected(null);
                  }}
                >
                  Sau
                </button>
              </div>
            </section>
          ) : null}
          {selected ? (
            <ReviewPanel
              key={selected}
              id={selected}
              onClose={() => setSelected(null)}
              onReviewed={load}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
