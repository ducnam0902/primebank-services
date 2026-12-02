import { LedgerEntrySelected } from '@/accounts/ledger.select';
import { TransferSelected } from './transfers.select';
import { LedgerEntryType, Prisma } from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';
import { TransferRepository } from './transfers.repository';
import { TransferNotFound } from '@/common/exceptions/transfer/transfer-not-found.exception';
import { TransferNotPending } from '@/common/exceptions/transfer/transfer-not-pending.exception';
import { LedgerService } from '@/accounts/ledger.service';

export interface ExecutedTransfer {
  transfer: TransferSelected;
  debitEntry: LedgerEntrySelected;
  creditEntry: LedgerEntrySelected;
}

@Injectable()
export class TransfersService {
  constructor(
    private readonly transferRepository: TransferRepository,
    private readonly ledgerService: LedgerService,
  ) {}

  async executeTransfer(
    tx: Prisma.TransactionClient,
    transferId: string,
  ): Promise<ExecutedTransfer> {
    const transfer = await this.transferRepository.claimPending(tx, transferId);
    if (!transfer) {
      if (!(await this.transferRepository.exists(tx, transferId)))
        throw new TransferNotFound();
      throw new TransferNotPending();
    }

    const legs = [
      { accountId: transfer.fromAccountId, type: LedgerEntryType.TRANSFER_OUT },
      { accountId: transfer.toAccountId, type: LedgerEntryType.TRANSFER_IN },
    ].sort((a, b) => a.accountId.localeCompare(b.accountId));

    const entries: Partial<Record<LedgerEntryType, LedgerEntrySelected>> = {};
    for (const leg of legs) {
      entries[leg.type] = await this.ledgerService.postEntry(tx, {
        accountId: leg.accountId,
        type: leg.type,
        amount: transfer.amount,
        transferId: transfer.id,
        description: transfer.description ?? undefined,
      });
    }

    return {
      transfer,
      debitEntry: entries.TRANSFER_OUT!,
      creditEntry: entries.TRANSFER_IN!,
    };
  }

  markFailed(transferId: string): Promise<boolean> {
    return this.transferRepository.markFailed(transferId);
  }
}
