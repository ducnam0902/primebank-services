import { toBankAccountName } from '@/accounts/utils/accounts.mapper';
import { VerificationDto } from '@/auth/dto/verification-response.dto';
import { CreateTransferResponseDto } from '../dto/create-transfer-response.dto';
import {
  TransferDetailSelected,
  TransferViewSelected,
} from '../transfers.select';
import { Prisma, TransferStatus } from '@/generated/prisma/client';
import { ConfirmTransferResponseDto } from '../dto/confirm-transfer-response.dto';
import {
  TransferDetailDto,
  TransferListItemDto,
} from '../dto/transfer-view.dto';
import { pendingExpiresAt, toDisplayStatus } from './transfer-status.util';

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

export function toTransferListItem(
  t: TransferViewSelected,
  own: ReadonlySet<string>,
  now: Date,
): TransferListItemDto {
  const sent = own.has(t.fromAccountId);
  const mine = sent ? t.fromAccount : t.toAccount;
  const other = sent ? t.toAccount : t.fromAccount;
  const status = toDisplayStatus(t.status, t.createdAt, now);
  return {
    id: t.id,
    referenceNumber: t.referenceNumber,
    direction: sent ? 'SENT' : 'RECEIVED',
    status,
    amount: t.amount.toFixed(2),
    description: t.description,
    accountNumber: mine.accountNumber,
    counterpartyAccountNumber: other.accountNumber,
    counterpartyName: toBankAccountName(other.customer.fullName),
    createdAt: t.createdAt,
    completedAt: status === TransferStatus.COMPLETED ? t.updatedAt : null,
  };
}

export function toTransferDetail(
  t: TransferViewSelected,
  own: ReadonlySet<string>,
  balanceAfter: Prisma.Decimal | null,
  now: Date,
): TransferDetailDto {
  const item = toTransferListItem(t, own, now);
  return {
    ...item,
    balanceAfter: balanceAfter ? balanceAfter.toFixed(2) : null,
    expiresAt:
      item.direction === 'SENT' && item.status === TransferStatus.PENDING
        ? pendingExpiresAt(t.createdAt)
        : null,
  };
}
