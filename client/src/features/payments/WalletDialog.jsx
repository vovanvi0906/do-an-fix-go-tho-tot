import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
export default function WalletDialog({
  title,
  subtitle,
  children,
  onClose,
  busy,
}) {
  const id = useId(),
    ref = useRef(null),
    close = useRef(onClose),
    locked = useRef(busy);
  close.current = onClose;
  locked.current = busy;
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.querySelector("button, input, select, textarea")?.focus();
    const key = (event) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape" && !locked.current) {
        event.preventDefault();
        close.current();
      }
      if (event.key !== "Tab") return;
      const fields = [
        ...ref.current.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
        ),
      ];
      if (!fields.length) return;
      if (event.shiftKey && document.activeElement === fields[0]) {
        event.preventDefault();
        fields.at(-1).focus();
      } else if (!event.shiftKey && document.activeElement === fields.at(-1)) {
        event.preventDefault();
        fields[0].focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus?.();
    };
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm sm:p-8"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="my-auto w-full max-w-xl rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111c2e]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-700/70">
          <div>
            <h2
              id={id}
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Đóng"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>
        <div className="p-6 text-slate-900 dark:text-slate-100">{children}</div>
      </div>
    </div>
  );
}
