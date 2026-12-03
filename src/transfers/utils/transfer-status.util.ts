import { TransferStatus } from '@/generated/prisma/enums';
import { PENDING_TRANSFER_TTL_MINUTES } from '../constants/transfer.constant';

const TTL_MS = PENDING_TRANSFER_TTL_MINUTES * 60_000;
export const pendingExpiresAt = (createdAt: Date): Date =>
  new Date(createdAt.getTime() + TTL_MS);
export const pendingCutoff = (now: Date): Date =>
  new Date(now.getTime() - TTL_MS);

export function toDisplayStatus(
  status: TransferStatus,
  createdAt: Date,
  now: Date,
): TransferStatus {
  const expired =
    status === TransferStatus.PENDING &&
    pendingExpiresAt(createdAt).getTime() <= now.getTime();
  return expired ? TransferStatus.FAILED : status;
}
