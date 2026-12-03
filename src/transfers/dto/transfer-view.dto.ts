import { ApiProperty } from '@nestjs/swagger';
import {
  TRANSFER_DIRECTIONS,
  type TransferDirection,
} from './list-transfers-query.dto';
import { TransferStatus } from '@/generated/prisma/client';

export class TransferListItemDto {
  id!: string;
  referenceNumber!: string;
  @ApiProperty({ enum: TRANSFER_DIRECTIONS })
  direction!: TransferDirection;
  @ApiProperty({ enum: TransferStatus, enumName: 'TransferStatus' })
  status!: TransferStatus;
  amount!: string;
  description!: string | null;
  accountNumber!: string;
  counterpartyAccountNumber!: string;
  counterpartyName!: string;
  createdAt!: Date;
  completedAt!: Date | null;
}
export class TransferDetailDto extends TransferListItemDto {
  balanceAfter!: string | null;
  expiresAt!: Date | null;
}
