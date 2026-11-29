import { Prisma } from '@/generated/prisma/client';

export const LEDGER_ENTRY_SELECT = {
  id: true,
  accountId: true,
  type: true,
  transferId: true,
  amount: true,
  balanceAfter: true,
  description: true,
  createdAt: true,
  createdById: true,
} satisfies Prisma.LedgerEntrySelect;

export type LedgerEntrySelected = Prisma.LedgerEntryGetPayload<{
  select: typeof LEDGER_ENTRY_SELECT;
}>;
