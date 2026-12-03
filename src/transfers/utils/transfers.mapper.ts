import { toBankAccountName } from '@/accounts/utils/accounts.mapper';
import { VerificationDto } from '@/auth/dto/verification-response.dto';
import { CreateTransferResponseDto } from '../dto/create-transfer-response.dto';
import { TransferDetailSelected } from '../transfers.select';
import { Prisma } from '@/generated/prisma/client';
import { ConfirmTransferResponseDto } from '../dto/confirm-transfer-response.dto';

export function toCreateTransferResponse(
  transfer: TransferDetailSelected,
  verification: VerificationDto | null,
): CreateTransferResponseDto {
  return {
    transferId: transfer.id,
    referenceNumber: transfer.referenceNumber,
    status: transfer.status,
    fromAccountNumber: transfer.fromAccount.accountNumber,
    toAccountNumber: transfer.toAccount.accountNumber,
    toAccountName: toBankAccountName(transfer.toAccount.customer.fullName),
    amount: transfer.amount.toFixed(2),
    description: transfer.description,
    createdAt: transfer.createdAt,
    verification,
  };
}

export function toConfirmTransferResponse(
  transfer: TransferDetailSelected,
  balanceAfter: Prisma.Decimal,
): ConfirmTransferResponseDto {
  return {
    transferId: transfer.id,
    referenceNumber: transfer.referenceNumber,
    status: transfer.status,
    fromAccountNumber: transfer.fromAccount.accountNumber,
    toAccountNumber: transfer.toAccount.accountNumber,
    toAccountName: toBankAccountName(transfer.toAccount.customer.fullName),
    amount: transfer.amount.toFixed(2),
    description: transfer.description,
    balanceAfter: balanceAfter.toFixed(2),
    completedAt: transfer.updatedAt,
  };
}
