import { PaginationMeta } from '../interfaces/paginated-result.interface';

export class PaginationMetaDto implements PaginationMeta {
  page!: number;
  limit!: number;
  total!: number;
  totalPages!: number;
  hasNextPage!: boolean;
  hasPreviousPage!: boolean;
}
