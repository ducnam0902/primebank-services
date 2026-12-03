import { PrismaService } from '@/database/prisma.service';
import {
  LedgerEntryType,
  Prisma,
  TransferStatus,
} from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';
import {
  TRANSFER_DETAIL_SELECT,
  TRANSFER_SELECT,
  TRANSFER_VIEW_SELECT,
  TransferDetailSelected,
  TransferSelected,
  TransferViewSelected,
} from './transfers.select';
import { TransferDirection } from './dto/list-transfers-query.dto';
import { pendingCutoff } from './utils/transfer-status.util';

export interface TransferListFilter {
  direction?: TransferDirection;
  status?: TransferStatus;
  createdFrom?: Date;
  createdBefore?: Date;
}

@Injectable()
export class TransferRepository {
  constructor(private readonly prisma: PrismaService) {}

  async claimPending(
    tx: Prisma.TransactionClient,
    id: string,
  ): Promise<TransferSelected | null> {
    try {
      return await tx.transfer.update({
        where: { id, status: TransferStatus.PENDING },
        data: { status: TransferStatus.COMPLETED },
        select: TRANSFER_SELECT,
      });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null; // không có lệnh nào ở trạng thái PENDING với id này
      }
      throw error;
    }
  }

  async markFailed(id: string): Promise<boolean> {
    const result = await this.prisma.transfer.updateMany({
      where: { id, status: TransferStatus.PENDING },
      data: { status: TransferStatus.FAILED },
    });
    return result.count === 1;
  }

  async exists(tx: Prisma.TransactionClient, id: string): Promise<boolean> {
    return (await tx.transfer.count({ where: { id } })) > 0;
  }

  async nextReferenceSequence(tx: Prisma.TransactionClient): Promise<string> {
    const [row] = await tx.$queryRaw<{ value: string }[]>`
    SELECT nextval('transfer_reference_seq')::text AS value`;
    return row.value;
  }

  create(
    tx: Prisma.TransactionClient,
    data: Prisma.TransferUncheckedCreateInput,
  ): Promise<TransferDetailSelected> {
    return tx.transfer.create({ data, select: TRANSFER_DETAIL_SELECT });
  }

  findByIdempotencyKey(key: string): Promise<TransferDetailSelected | null> {
    return this.prisma.transfer.findUnique({
      where: { idempotencyKey: key },
      select: TRANSFER_DETAIL_SELECT,
    });
  }
  findOwned(
    userId: string,
    id: string,
  ): Promise<TransferDetailSelected | null> {
    return this.prisma.transfer.findFirst({
      where: { id, fromAccount: { customer: { userId } } },
      select: TRANSFER_DETAIL_SELECT,
    });
  }

  async findDebitBalanceAfter(
    transferId: string,
  ): Promise<Prisma.Decimal | null> {
    const entry = await this.prisma.ledgerEntry.findFirst({
      where: { transferId, type: LedgerEntryType.TRANSFER_OUT },
      select: { balanceAfter: true },
    });
    return entry?.balanceAfter ?? null;
  }

  private visibleTo(ids: string[]): Prisma.TransferWhereInput {
    return {
      OR: [
        { fromAccountId: { in: ids } },
        { toAccountId: { in: ids }, status: TransferStatus.COMPLETED },
      ],
    };
  }

  private statusWhere(
    status: TransferStatus,
    now: Date,
  ): Prisma.TransferWhereInput {
    const cutoff = pendingCutoff(now);
    switch (status) {
      case TransferStatus.PENDING:
        return { status, createdAt: { gt: cutoff } };
      case TransferStatus.FAILED:
        return {
          OR: [
            { status },
            { status: TransferStatus.PENDING, createdAt: { lte: cutoff } },
          ],
        };
      default:
        return { status };
    }
  }

  async findPageForAccounts(
    ids: string[],
    filter: TransferListFilter,
    page: { skip: number; take: number },
    now: Date,
  ): Promise<{ items: TransferViewSelected[]; total: number }> {
    const and: Prisma.TransferWhereInput[] = [this.visibleTo(ids)];
    if (filter.direction === 'SENT') and.push({ fromAccountId: { in: ids } });
    else if (filter.direction === 'RECEIVED')
      and.push({ fromAccountId: { notIn: ids } });
    if (filter.status) and.push(this.statusWhere(filter.status, now));
    if (filter.createdFrom || filter.createdBefore) {
      and.push({
        createdAt: { gte: filter.createdFrom, lt: filter.createdBefore },
      });
    }
    const where: Prisma.TransferWhereInput = { AND: and };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.transfer.findMany({
        where,
        select: TRANSFER_VIEW_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...page,
      }),
      this.prisma.transfer.count({ where }),
    ]);
    return { items, total };
  }

  findVisibleById(
    ids: string[],
    id: string,
  ): Promise<TransferViewSelected | null> {
    return this.prisma.transfer.findFirst({
      where: { AND: [{ id }, this.visibleTo(ids)] },
      select: TRANSFER_VIEW_SELECT,
    });
  }

  async findBalanceAfter(
    transferId: string,
    accountId: string,
  ): Promise<Prisma.Decimal | null> {
    const e = await this.prisma.ledgerEntry.findFirst({
      where: { transferId, accountId },
      select: { balanceAfter: true },
    });
    return e?.balanceAfter ?? null;
  }

  async sumOutgoingForDay(
    tx: Prisma.TransactionClient,
    fromAccountId: string,
    day: { start: Date; endExclusive: Date },
    now: Date,
  ): Promise<Prisma.Decimal> {
    const result = await tx.transfer.aggregate({
      _sum: { amount: true },
      where: {
        fromAccountId,
        createdAt: { gte: day.start, lt: day.endExclusive },
        OR: [
          { status: TransferStatus.COMPLETED },
          {
            status: TransferStatus.PENDING,
            createdAt: { gt: pendingCutoff(now) },
          },
        ],
      },
    });
    return result._sum.amount ?? new Prisma.Decimal(0);
  }
}
