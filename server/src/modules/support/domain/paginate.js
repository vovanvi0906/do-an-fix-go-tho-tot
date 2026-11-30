export const paginate = (dto) => {
  const page = dto.page || 1;
  const limit = dto.limit || 10;
  return { page, limit, skip: (page - 1) * limit };
};

export const pageInfo = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
