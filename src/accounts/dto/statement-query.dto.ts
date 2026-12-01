import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { OmitType } from '@nestjs/swagger';
import { IsISO8601, IsOptional, Length } from 'class-validator';

export type PageParams = Pick<PaginationQueryDto, 'page' | 'limit'>;

export class StatementQueryDto extends OmitType(PaginationQueryDto, [
  'sortBy',
  'sortOrder',
]) {
  @IsOptional()
  @IsISO8601({ strict: true })
  @Length(10, 10)
  from?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  @Length(10, 10)
  to?: string;
}
