import { PrismaService } from '@/database/prisma.service';
import { AccountStatus, Prisma } from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';
import { PostEntryInput } from './dto/post-entry.dto';
import { LEDGER_ENTRY_SELECT, LedgerEntrySelected } from './ledger.select';

interface AccountLockResult {
  id: string;
  balance: Prisma.Decimal;
  status: AccountStatus;
}

@Injectable()
export class LedgerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async lockAccount(
    tx: Prisma.TransactionClient,
    id: string,
  ): Promise<AccountLockResult | null> {
    const rows = await tx.$queryRaw<
      AccountLockResult[]
    >`SELECT id, balance, status FROM accounts WHERE id = ${id}::uuid FOR NO KEY UPDATE`;
    return rows[0] ?? null;
  }

  async updateBalance(
    tx: Prisma.TransactionClient,
    accountId: string,
    balance: Prisma.Decimal,
  ): Promise<void> {
    await (tx ?? this.prisma).account.update({
      where: {
        id: accountId,
      },
      data: {
        balance,
      },
    });
  }

  createEntry(
    tx: Prisma.TransactionClient,
    data: PostEntryInput & { balanceAfter: Prisma.Decimal },
  ): Promise<LedgerEntrySelected> {
    return tx.ledgerEntry.create({ data, select: LEDGER_ENTRY_SELECT });
  }

  findByIdempotencyKey(key: string): Promise<LedgerEntrySelected | null> {
    return this.prisma.ledgerEntry.findUnique({
      where: { idempotencyKey: key },
      select: LEDGER_ENTRY_SELECT,
    });
  }
}
