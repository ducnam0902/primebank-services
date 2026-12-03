import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { TransferStatus } from '@/generated/prisma/client';
import { OmitType } from '@nestjs/swagger';
import { IsEnum, IsIn, IsISO8601, IsOptional, Length } from 'class-validator';

export const TRANSFER_DIRECTIONS = ['SENT', 'RECEIVED'] as const;
export type TransferDirection = (typeof TRANSFER_DIRECTIONS)[number];

export class ListTransfersQueryDto extends OmitType(PaginationQueryDto, [
  'sortBy',
  'sortOrder',
]) {
  @IsOptional()
  @IsIn(TRANSFER_DIRECTIONS)
  direction?: TransferDirection;
  @IsOptional()
  @IsEnum(TransferStatus)
  status?: TransferStatus;
  @IsOptional()
  @IsISO8601({ strict: true })
  @Length(10, 10)
  from?: string;
  @IsOptional()
  @IsISO8601({ strict: true })
  @Length(10, 10)
  to?: string;
}
