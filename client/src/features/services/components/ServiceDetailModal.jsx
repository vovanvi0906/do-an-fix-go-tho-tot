import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Layers, CheckCircle2, XCircle } from 'lucide-react';

/**
 * ServiceDetailModal Component
 * Hiển thị chi tiết thông số gói dịch vụ khi Admin bấm vào icon Xem (Eye).
 */
export default function ServiceDetailModal({ isOpen, onClose, service }) {
  if (!isOpen || !service) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-surface  select-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 8 }}
          transition={{ duration: 0.15 }}
          className="relative w-full max-w-md bg-surface dark:bg-surface border border-border dark:border-border rounded-card p-6 shadow-sm space-y-4"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-text-muted hover:text-text dark:hover:text-white hover:bg-disabled-bg dark:hover:bg-surface transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3 pr-8">
            <div className="w-10 h-10 rounded-control bg-brand-tint dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-brand dark:text-blue-400 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-text dark:text-white tracking-tight">
                {service.name}
              </h3>
              <p className="text-caption text-text-secondary dark:text-text-secondary">
                Mã dịch vụ: <span className="font-mono">{service.id?.slice(0, 8)}...</span>
              </p>
            </div>
          </div>

          {/* Detail List */}
          <div className="space-y-2.5 text-caption">
            <div className="p-3 rounded-control bg-canvas dark:bg-surface border border-border dark:border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary dark:text-text-secondary">Danh mục:</span>
                <span className="font-bold text-text dark:text-text px-2 py-0.5 rounded-md bg-slate-200/60 dark:bg-surface text-caption">
                  {service.category?.name || 'Chung'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-text-secondary dark:text-text-secondary">Giá khởi điểm:</span>
                <span className="font-bold font-mono text-success dark:text-emerald-400 text-body">
                  {Number(service.basePrice).toLocaleString('vi-VN')} đ
                  <span className="text-caption text-text-muted font-normal">/{service.unit || 'lần'}</span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-text-secondary dark:text-text-secondary">Thời lượng dự kiến:</span>
                <span className="font-mono text-text dark:text-text">
                  {service.estimatedDurationMin || 60} phút
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-text-secondary dark:text-text-secondary">Trạng thái:</span>
                {service.isActive ? (
                  <span className="inline-flex items-center gap-1 text-success dark:text-emerald-400 font-bold text-caption">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đang hoạt động</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-text-muted font-medium text-caption">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tạm ngưng</span>
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-text-secondary dark:text-text-secondary">Số đơn đã phục vụ:</span>
                <span className="font-mono font-bold text-brand dark:text-blue-400">
                  {service._count?.orders ?? 0} đơn
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <span className="text-text-secondary dark:text-text-secondary font-semibold block text-caption">
                Mô tả chi tiết:
              </span>
              <p className="p-3 rounded-control bg-canvas dark:bg-surface border border-border dark:border-border text-text dark:text-text leading-relaxed">
                {service.description || 'Chưa có mô tả chi tiết cho gói dịch vụ này.'}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end pt-2 border-t border-border dark:border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-control text-caption font-semibold text-text-secondary dark:text-text hover:text-text dark:hover:text-white hover:bg-disabled-bg dark:hover:bg-surface border border-border dark:border-border transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
