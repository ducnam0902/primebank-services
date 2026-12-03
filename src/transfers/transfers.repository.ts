import { PrismaService } from '@/database/prisma.service';
import { Prisma, TransferStatus } from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';
import {
  TRANSFER_DETAIL_SELECT,
  TRANSFER_SELECT,
  TransferDetailSelected,
} from './transfers.select';

@Injectable()
export class TransferRepository {
  constructor(private readonly prisma: PrismaService) {}

  async claimPending(tx: Prisma.TransactionClient, id: string) {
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
}
