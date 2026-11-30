import { Injectable } from '@nestjs/common';
import { LedgerRepository } from './ledger.repository';
import { AccountStatus, Prisma } from '@/generated/prisma/client';
import { AccountNotActive } from '@/common/exceptions/account/account-not-active.exception';
import { AccountNotFound } from '@/common/exceptions/account/account-not-found.exception';
import { ENTRY_DIRECTION } from './constants/ledger.constant';
import { InsufficientFunds } from '@/common/exceptions/account/insufficient-funds.exception';
import { PostEntryInput } from './dto/post-entry.dto';
import { LedgerEntrySelected } from './ledger.select';
@Injectable()
export class LedgerService {
  constructor(private readonly ledgerRepository: LedgerRepository) {}

  async postEntry(
    tx: Prisma.TransactionClient,
    input: PostEntryInput,
  ): Promise<LedgerEntrySelected> {
    if (input.amount.lte(0)) {
      throw new Error('Ledger amount must be positive');
    }

    const account = await this.ledgerRepository.lockAccount(
      tx,
      input.accountId,
    );

    if (!account) {
      throw new AccountNotFound();
    }

    if (account.status !== AccountStatus.ACTIVE) {
      throw new AccountNotActive();
    }

    const newBalance =
      ENTRY_DIRECTION[input.type] === 'CREDIT'
        ? account.balance.plus(input.amount)
        : account.balance.minus(input.amount);

    if (newBalance.lt(0)) {
      throw new InsufficientFunds();
    }

    await this.ledgerRepository.updateBalance(tx, account.id, newBalance);

    return this.ledgerRepository.createEntry(tx, {
      ...input,
      balanceAfter: newBalance,
    });
  }

  async findByIdempotencyKey(key: string): Promise<LedgerEntrySelected | null> {
    return this.ledgerRepository.findByIdempotencyKey(key);
  }
}
