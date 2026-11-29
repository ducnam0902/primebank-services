import { LedgerEntryType } from '@/generated/prisma/client';

export const ENTRY_DIRECTION = {
  DEPOSIT: 'CREDIT',
  TRANSFER_IN: 'CREDIT',
  TRANSFER_OUT: 'DEBIT',
} as const satisfies Record<LedgerEntryType, 'CREDIT' | 'DEBIT'>;
