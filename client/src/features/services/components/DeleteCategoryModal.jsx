import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Loader2, AlertTriangle, Trash2 } from 'lucide-react';

/**
 * DeleteCategoryModal Component
 * Modal xác nhận xóa danh mục ngành nghề an toàn.
 * Hỗ trợ xóa vĩnh viễn cả khi danh mục chứa các dịch vụ con.
 */
export default function DeleteCategoryModal({
  isOpen,
  onClose,
  onConfirm,
  categoryName,
  serviceCount = 0,
  isSubmitting = false,
}) {
  const [forceDelete, setForceDelete] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setForceDelete(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-surface  select-none">
      <div className="relative w-full max-w-md bg-surface dark:bg-surface border border-border dark:border-border rounded-card p-6 shadow-sm space-y-4 animate-in zoom-in-95 duration-150">
        {/* Close Button */}
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-text-muted hover:text-text dark:hover:text-white hover:bg-disabled-bg dark:hover:bg-surface transition-colors cursor-pointer disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header with Danger Icon */}
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-control bg-danger-bg dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 flex items-center justify-center text-danger dark:text-rose-400 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1 pr-6">
            <h3 className="text-base font-bold text-text dark:text-white tracking-tight leading-snug">
              Xác Nhận Xóa Danh Mục
            </h3>
            <p className="text-caption text-text-secondary dark:text-text-secondary leading-relaxed">
              Bạn có chắc chắn muốn xóa nhóm ngành nghề này?
            </p>
            {categoryName && (
              <div className="text-caption font-bold text-danger dark:text-rose-300 mt-1 p-2 rounded-lg bg-rose-50/50 dark:bg-surface border border-rose-200/60 dark:border-border truncate">
                Danh mục: {categoryName} {serviceCount > 0 ? `(${serviceCount} dịch vụ trực thuộc)` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Service Warning & Force Delete Option */}
        <div className="p-3.5 rounded-control bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 space-y-2">
          <div className="flex items-start gap-2.5">
            <input
              id="force-delete-cat-checkbox"
              type="checkbox"
              checked={forceDelete}
              onChange={(e) => setForceDelete(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-border dark:border-border text-danger focus:ring-rose-500 cursor-pointer"
            />
            <label
              htmlFor="force-delete-cat-checkbox"
              className="text-caption text-text dark:text-text cursor-pointer select-none"
            >
              <span className="font-bold text-danger dark:text-rose-400 block">
                Xóa vĩnh viễn (kèm {serviceCount} dịch vụ trực thuộc)
              </span>
              <span className="text-caption text-text-secondary dark:text-text-secondary block mt-0.5 leading-relaxed">
                {serviceCount > 0
                  ? `Xóa triệt để danh mục "${categoryName}" cùng toàn bộ ${serviceCount} gói dịch vụ con khỏi hệ thống.`
                  : 'Xóa hoàn toàn danh mục này khỏi cơ sở dữ liệu.'}
              </span>
            </label>
          </div>
        </div>

        {/* Soft delete note when unchecked */}
        {!forceDelete && (
          <p className="text-caption text-text-secondary dark:text-text-secondary italic p-2.5 rounded-lg bg-slate-50/70 dark:bg-surface border border-border dark:border-border flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
            <span>
              Khi bỏ chọn: Hệ thống sẽ giữ lại dữ liệu và chỉ chuyển danh mục sang trạng thái <strong>Tạm ngưng</strong>.
            </span>
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border dark:border-border">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 rounded-control text-caption font-semibold text-text-secondary dark:text-text hover:text-text dark:hover:text-white hover:bg-disabled-bg dark:hover:bg-surface border border-border dark:border-border transition-colors cursor-pointer disabled:opacity-40"
          >
            Hủy thao tác
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm(forceDelete)}
            className="px-5 py-2 rounded-control bg-rose-600 hover:bg-rose-500 text-white font-bold text-caption shadow-md shadow-rose-600/20 border border-rose-500/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 active:scale-95"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {forceDelete
                    ? `Xóa vĩnh viễn${serviceCount > 0 ? ` (${serviceCount} DV)` : ''}`
                    : 'Chuyển sang tạm ngưng'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
