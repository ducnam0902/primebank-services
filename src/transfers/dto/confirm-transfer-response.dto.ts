import { TransferStatus } from '@/generated/prisma/enums';

export class ConfirmTransferResponseDto {
  transferId!: string;
  referenceNumber!: string;
  status!: TransferStatus;
  fromAccountNumber!: string;
  toAccountNumber!: string;
  toAccountName!: string;
  amount!: string;
  description!: string | null;
  balanceAfter!: string;
  completedAt!: Date;
}
