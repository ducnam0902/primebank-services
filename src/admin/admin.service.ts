import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { DepositResponseDto } from './dto/deposit-response.dto';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { AccountNotFound } from '@/common/exceptions/account/account-not-found.exception';
import { SelfDepositNotAllowed } from '@/common/exceptions/account/self-deposit-not-allowed.exception';
import { LedgerEntryType, Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/database/prisma.service';
import { AccountRepository } from '@/accounts/accounts.repository';
import { LedgerService } from '@/accounts/ledger.service';
import { isIdempotencyKeyConflict } from '@/common/utils/prisma-error.util';
import { IdempotencyKeyReused } from '@/common/exceptions/account/idempotency-key-reused.exception';
import { toDepositResponse } from './utils/admin.mapper';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountRepository: AccountRepository,
    private readonly ledgerEntryService: LedgerService,
  ) {}

  async deposits(
    dto: CreateDepositDto,
    idempotencyKey: string,
    adminId: string,
  ): Promise<DepositResponseDto> {
    const account = await this.accountRepository.findForDeposit(
      dto.accountNumber,
    );
    if (!account) throw new AccountNotFound();

    if (account.customer.userId === adminId) throw new SelfDepositNotAllowed();

    const amount = new Prisma.Decimal(dto.amount);

    try {
      const entry = await this.prisma.$transaction((tx) =>
        this.ledgerEntryService.postEntry(tx, {
          accountId: account.id,
          type: LedgerEntryType.DEPOSIT,
          amount,
          description: dto.description ?? 'Cash deposit',
          createdById: adminId,
          idempotencyKey,
        }),
      );

      return toDepositResponse(entry, account.accountNumber);
    } catch (error: unknown) {
      if (!isIdempotencyKeyConflict(error)) throw error;
      return this.replayDeposit(idempotencyKey, account, amount);
    }
  }

  private async replayDeposit(
    idempotencyKey: string,
    account: { id: string; accountNumber: string },
    amount: Prisma.Decimal,
  ): Promise<DepositResponseDto> {
    const existing =
      await this.ledgerEntryService.findByIdempotencyKey(idempotencyKey);
    if (!existing) {
      throw new InternalServerErrorException(
        'Idempotency conflict without stored entry',
      );
    }

    const isSameRequest =
      existing.type === LedgerEntryType.DEPOSIT &&
      existing.accountId === account.id &&
      existing.amount.equals(amount);
    if (!isSameRequest) throw new IdempotencyKeyReused();

    return toDepositResponse(existing, account.accountNumber);
  }
}
