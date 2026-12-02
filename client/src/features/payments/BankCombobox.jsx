import React, { useId, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
const normalize = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

export default function BankCombobox({
  banks,
  value,
  onChange,
  disabled,
  loading,
}) {
  const id = useId();
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [active, setActive] = useState(-1);
  const selected = banks.find((bank) => bank.code === value);
  const filtered = banks.filter((bank) =>
    normalize(
      [bank.shortName, bank.name, bank.code, ...(bank.aliases || [])].join(" "),
    ).includes(normalize(query)),
  );
  const choose = (bank) => {
    onChange(bank);
    setOpen(false);
    setQuery("");
    setActive(-1);
  };
  return (
    <div
      className="relative space-y-1 sm:col-span-2"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setQuery("");
          setActive(-1);
        }
      }}
    >
      <label htmlFor={id} className="block text-sm">
        Ngân hàng
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={
            open && active >= 0 && filtered[active]
              ? `${id}-option-${active}`
              : undefined
          }
          autoComplete="off"
          required
          disabled={disabled || loading}
          placeholder={
            loading ? "Đang tải ngân hàng…" : "Chọn hoặc gõ tên / mã ngân hàng…"
          }
          value={
            open
              ? query
              : selected
                ? `${selected.shortName || selected.name} — ${selected.code}`
                : ""
          }
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setActive(-1);
          }}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(-1);
            if (value) onChange(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              setOpen(false);
              setQuery("");
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              setActive((index) =>
                filtered.length
                  ? Math.max(
                      0,
                      Math.min(
                        filtered.length - 1,
                        index + (event.key === "ArrowDown" ? 1 : -1),
                      ),
                    )
                  : -1,
              );
            } else if (event.key === "Enter" && open) {
              event.preventDefault();
              if (filtered[active < 0 ? 0 : active])
                choose(filtered[active < 0 ? 0 : active]);
            }
          }}
          className="w-full rounded-xl border border-slate-300 bg-transparent py-3 pl-10 pr-10 text-sm outline-none focus:border-sky-500 disabled:opacity-50 dark:border-slate-600"
        />
        <ChevronDown
          className={`pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </div>
      {open && !disabled && !loading ? (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label="Danh sách ngân hàng"
          className="absolute left-0 right-0 z-20 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-600 dark:bg-slate-900"
        >
          {filtered.length ? (
            filtered.map((bank, index) => (
              <div
                key={bank.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={value === bank.code}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(bank)}
                onMouseEnter={() => setActive(index)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${active === index ? "bg-sky-50 dark:bg-sky-950" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {bank.shortName || bank.name} — {bank.code}
                  </p>
                  <p
                    className="truncate text-xs text-slate-500 dark:text-slate-400"
                    title={bank.name}
                  >
                    {bank.name}
                  </p>
                </div>
                {value === bank.code ? (
                  <Check className="h-4 w-4 text-sky-500" />
                ) : null}
              </div>
            ))
          ) : (
            <p className="px-3 py-5 text-sm text-slate-500">
              Không có ngân hàng phù hợp. Thử tên hoặc mã khác.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
