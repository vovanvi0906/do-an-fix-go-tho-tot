import {BadRequestException,NotFoundException} from '@nestjs/common';
const fail=(code,message)=>{throw new BadRequestException({code,message});};
export function pageQuery(query = {}) {
  const page = Number(query.page ?? 1),
    limit = Number(query.limit ?? 20);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    page > 100000
  )
    fail('INVALID_PAGINATION', 'Phân trang không hợp lệ (limit 1–100).');
  if (
    query.search != null &&
    (typeof query.search !== 'string' || query.search.length > 200)
  )
    fail('INVALID_SEARCH', 'Từ khóa tối đa 200 ký tự.');
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    search: query.search?.trim() || '',
  };
}
export async function activeTarget(db, targetId, categoryId) {
  if (typeof targetId !== 'string' || !targetId)
    fail('TARGET_REQUIRED', 'Vui lòng xác nhận thiết bị.');
  const target = await db.serviceTarget.findUnique({
    where: { id: targetId },
    include: { category: true },
  });
  if (!target?.isActive || !target.category?.isActive)
    throw new NotFoundException({
      code: 'TARGET_NOT_AVAILABLE',
      message: 'Thiết bị hoặc danh mục đã ngừng hoạt động.',
    });
  if (categoryId && categoryId !== target.categoryId)
    fail('TARGET_CATEGORY_MISMATCH', 'Thiết bị không thuộc danh mục đã chọn.');
  return target;
}

export function buildServiceWhere(categoryId, targetId, search = '') {
  const filters = [{ OR: [{ targetId: null }, { target: { isActive: true } }] }];
  if (search) {
    filters.push({
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    });
  }
  return {
    isActive: true,
    ...(categoryId ? { categoryId } : {}),
    ...(targetId ? { targetId } : {}),
    category: { isActive: true },
    AND: filters,
  };
}
