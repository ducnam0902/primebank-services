import { ApiProperty } from '@nestjs/swagger';
import { LedgerEntryType } from '@/generated/prisma/enums';
import { PaginationMetaDto } from '@/common/dto/pagination-meta.dto';

export type EntryDirection = 'CREDIT' | 'DEBIT';

export class StatementEntryDto {
  id!: string;

  @ApiProperty({ enum: LedgerEntryType, enumName: 'LedgerEntryType' })
  type!: LedgerEntryType;

  @ApiProperty({ enum: ['CREDIT', 'DEBIT'] })
  direction!: EntryDirection;

  @ApiProperty({ example: '500000.00' })
  amount!: string;

  @ApiProperty({ example: '508000.00' })
  balanceAfter!: string;

  description!: string | null;

  transferId!: string | null;

  createdAt!: Date;
}

export class StatementResponseDto {
  @ApiProperty({ example: '1000000000009' })
  accountNumber!: string;

  @ApiProperty({ example: 'VND' })
  currency!: string;

  @ApiProperty({ example: '2026-11-01' })
  from!: string;

  @ApiProperty({ example: '2026-11-30' })
  to!: string;

  @ApiProperty({ example: '0.00' })
  openingBalance!: string;

  @ApiProperty({ example: '508000.00' })
  closingBalance!: string;

  entries!: StatementEntryDto[];

  meta!: PaginationMetaDto;
}
