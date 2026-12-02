import { PrismaService } from '@/database/prisma.service';
import { Prisma, TransferStatus } from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';
import { TRANSFER_SELECT } from './transfers.select';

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
}
