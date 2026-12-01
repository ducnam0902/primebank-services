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

export interface StatementRows {
  total: number;
  entries: LedgerEntrySelected[];
  openingBalance: Prisma.Decimal;
  closingBalance: Prisma.Decimal;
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

  async findStatement(
    accountId: string,
    start: Date,
    endExclusive: Date,
    page: { skip: number; take: number },
  ): Promise<StatementRows> {
    const inPeriod = {
      accountId,
      createdAt: { gte: start, lt: endExclusive },
    } satisfies Prisma.LedgerEntryWhereInput;
    const latestFirst = [
      { createdAt: 'desc' },
      { id: 'desc' },
    ] satisfies Prisma.LedgerEntryOrderByWithRelationInput[];

    const [total, entries, opening, closing] = await this.prisma.$transaction(
      [
        this.prisma.ledgerEntry.count({ where: inPeriod }),
        this.prisma.ledgerEntry.findMany({
          where: inPeriod,
          orderBy: latestFirst,
          skip: page.skip,
          take: page.take,
          select: LEDGER_ENTRY_SELECT,
        }),
        this.prisma.ledgerEntry.findFirst({
          where: { accountId, createdAt: { lt: start } },
          orderBy: latestFirst,
          select: { balanceAfter: true },
        }),
        this.prisma.ledgerEntry.findFirst({
          where: { accountId, createdAt: { lt: endExclusive } },
          orderBy: latestFirst,
          select: { balanceAfter: true },
        }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    return {
      total,
      entries,
      openingBalance: opening?.balanceAfter ?? new Prisma.Decimal(0),
      closingBalance: closing?.balanceAfter ?? new Prisma.Decimal(0),
    };
  }
}
