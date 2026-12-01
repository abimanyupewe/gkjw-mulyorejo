export type PaginationInput = {
  page?: number;
  limit?: number;
};

export type Pagination = {
  page: number;
  limit: number;
  skip: number;
  take: number;
};

export function getPagination(input: PaginationInput): Pagination {
  const page = input.page ?? 1;
  const limit = input.limit ?? 20;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function paginationMeta(
  page: number,
  limit: number,
  total: number,
): { page: number; limit: number; total: number; totalPages: number } {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
