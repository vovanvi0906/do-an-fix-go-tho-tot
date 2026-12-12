import { BadRequestException, ConflictException, Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { checkVoucher } from './voucher.domain';

@Injectable()
@Dependencies(PrismaService)
export class VouchersService {
  constructor(prisma) { this.prisma = prisma; }
  async list(query = {}) {
    const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(query.limit, 10) || 20));
    const search = String(query.search || '').trim().slice(0, 120);
    const where = { ...(search ? { OR: [{ code: { contains: search, mode: 'insensitive' } }, { title: { contains: search, mode: 'insensitive' } }] } : {}),
      ...(['true', 'false'].includes(query.isActive) ? { isActive: query.isActive === 'true' } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.voucher.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.voucher.count({ where }),
    ]);
    return { items, total, page, limit };
  }
  async save(id, input) {
    if (new Date(input.endDate) <= new Date(input.startDate)) throw new BadRequestException('Hạn kết thúc phải sau thời điểm bắt đầu.');
    if (input.discountType === 'PERCENTAGE' && input.discountValue > 100) throw new BadRequestException('Phần trăm giảm tối đa là 100%.');
    if (input.discountType === 'FIXED' && !Number.isSafeInteger(input.discountValue)) throw new BadRequestException('Số tiền giảm phải là số nguyên VND.');
    if (input.categoryId && !await this.prisma.serviceCategory.count({ where: { id: input.categoryId, isActive: true } })) throw new BadRequestException('Danh mục không khả dụng.');
    const data = { ...input, categoryId: input.categoryId || null, minOrderValue: input.minOrderValue ?? null,
      maxDiscount: input.maxDiscount ?? null, usageLimit: input.usageLimit ?? null,
      startDate: new Date(input.startDate), endDate: new Date(input.endDate) };
    try {
      if (!id) return await this.prisma.voucher.create({ data });
      return await this.prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM vouchers WHERE id = ${id} FOR UPDATE`;
        const current = await tx.voucher.findUnique({ where: { id } });
        if (!current) throw new NotFoundException('Không tìm thấy voucher.');
        if (data.code !== current.code) throw new BadRequestException('Không được đổi mã voucher đã tạo.');
        if (data.usageLimit != null && data.usageLimit < current.usedCount) throw new BadRequestException('Tổng lượt tối đa không được nhỏ hơn lượt đã dùng.');
        return tx.voucher.update({ where: { id }, data });
      });
    } catch (error) {
      if (error.code === 'P2002') throw new ConflictException('Mã voucher đã tồn tại.');
      throw error;
    }
  }
  async activate(id, isActive) {
    try { return await this.prisma.voucher.update({ where: { id }, data: { isActive } }); }
    catch (error) { if (error.code === 'P2025') throw new NotFoundException('Không tìm thấy voucher.'); throw error; }
  }
  async available(customerId) {
    const now = new Date();
    const rows = await this.prisma.voucher.findMany({ where: { isActive: true, startDate: { lte: now }, endDate: { gt: now } }, orderBy: { endDate: 'asc' }, take: 100 });
    const [usage, orders] = await Promise.all([
      this.prisma.voucherRedemption.groupBy({ by: ['voucherId'], where: { customerId, releasedAt: null }, _count: true }),
      this.prisma.order.count({ where: { customerId, status: { not: 'CANCELLED' } } }),
    ]);
    const counts = new Map(usage.map(row => [row.voucherId, row._count]));
    return rows.filter(v => (v.usageLimit == null || v.usedCount < v.usageLimit) && (counts.get(v.id) || 0) < v.perUserLimit && (!v.firstOrderOnly || !orders));
  }
  async preview(customerId, { code, serviceId }) {
    const service = await this.prisma.service.findFirst({ where: { id: serviceId, isActive: true, category: { isActive: true },
      OR: [{ targetId: null }, { target: { isActive: true } }] } });
    if (!service) throw new BadRequestException('Vui lòng chọn dịch vụ đang hoạt động.');
    const quote = await checkVoucher(this.prisma, code, customerId, Number(service.basePrice), service.categoryId);
    const { voucher, ...result } = quote;
    return { ...result, serviceId, title: voucher.title, message: 'FixGo tài trợ khoản giảm. Mã được kiểm tra lại khi tạo đơn.' };
  }
}
