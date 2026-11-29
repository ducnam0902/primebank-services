import { LedgerEntryType, Prisma } from '@/generated/prisma/client';

export interface PostEntryInput {
  accountId: string;
  type: LedgerEntryType;
  amount: Prisma.Decimal;
  transferId?: string;
  description?: string;
  idempotencyKey?: string;
  createdById?: string;
}
