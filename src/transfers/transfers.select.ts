import { Prisma } from '@/generated/prisma/client';

export const TRANSFER_SELECT = {
  id: true,
  referenceNumber: true,
  fromAccountId: true,
  toAccountId: true,
  amount: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TransferSelect;

export type TransferSelected = Prisma.TransferGetPayload<{
  select: typeof TRANSFER_SELECT;
}>;
