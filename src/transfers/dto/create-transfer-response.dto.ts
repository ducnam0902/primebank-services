import { VerificationDto } from '@/auth/dto/verification-response.dto';
import { TransferStatus } from '@/generated/prisma/client';

export class CreateTransferResponseDto {
  transferId!: string;
  referenceNumber!: string;
  status!: TransferStatus;
  fromAccountNumber!: string;
  toAccountNumber!: string;
  toAccountName!: string;
  amount!: string;
  description!: string | null;
  createdAt!: Date;
  verification!: VerificationDto | null;
}
