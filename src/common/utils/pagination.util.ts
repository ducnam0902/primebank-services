import { PageParams } from '@/accounts/dto/statement-query.dto';
import { PaginationQueryDto } from '../dto/pagination-query.dto';
import {
  PaginatedResult,
  PaginationMeta,
} from '../interfaces/paginated-result.interface';

export function getPrismaPagination(query: PageParams): {
  skip: number;
  take: number;
} {
  return {
    skip: (query.page - 1) * query.limit,
    take: query.limit,
  };
}

export function buildPaginationMeta(
  query: PageParams,
  total: number,
): PaginationMeta {
  const totalPages = Math.ceil(total / query.limit);

  return {
    page: query.page,
    limit: query.limit,
    total,
    totalPages,
    hasNextPage: query.page < totalPages,
    hasPreviousPage: query.page > 1,
  };
}

export function buildPaginatedResult<T>(
  data: T[],
  query: PaginationQueryDto,
  total: number,
): PaginatedResult<T> {
  return { data, meta: buildPaginationMeta(query, total) };
}
