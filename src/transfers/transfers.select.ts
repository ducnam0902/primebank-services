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

export const TRANSFER_DETAIL_SELECT = {
  ...TRANSFER_SELECT,
  fromAccount: {
    select: {
      accountNumber: true,
      customer: { select: { userId: true } },
    },
  },
  toAccount: {
    select: {
      accountNumber: true,
      customer: { select: { fullName: true } },
    },
  },
} satisfies Prisma.TransferSelect;

export type TransferDetailSelected = Prisma.TransferGetPayload<{
  select: typeof TRANSFER_DETAIL_SELECT;
}>;

export const TRANSFER_VIEW_SELECT = {
  ...TRANSFER_SELECT,
  fromAccount: {
    select: { accountNumber: true, customer: { select: { fullName: true } } },
  },
  toAccount: {
    select: { accountNumber: true, customer: { select: { fullName: true } } },
  },
} satisfies Prisma.TransferSelect;
export type TransferViewSelected = Prisma.TransferGetPayload<{
  select: typeof TRANSFER_VIEW_SELECT;
}>;
