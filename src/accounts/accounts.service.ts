import { AccountNotFound } from '@/common/exceptions/account/account-not-found.exception';
import { AccountStatus, AccountType, Prisma } from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';
import { AccountRepository } from './accounts.repository';
import { AccountSelected } from './accounts.select';
import { AccountLookupResponseDto } from './dto/account-lookup-response.dto';
import { AccountResponseDto } from './dto/account-response.dto';
import { StatementQueryDto } from './dto/statement-query.dto';
import { StatementResponseDto } from './dto/statement-response.dto';
import { LedgerRepository } from './ledger.repository';
import { withCheckDigit } from './utils/account-number.util';
import { resolveStatementPeriod } from './utils/statement-period.util';
import {
  toAccountResponse,
  toBankAccountName,
  toStatementEntry,
} from './utils/accounts.mapper';
import {
  buildPaginationMeta,
  getPrismaPagination,
} from '@/common/utils/pagination.util';

@Injectable()
export class AccountsService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly ledgerRepository: LedgerRepository,
  ) {}

  async openDefaultAccount(
    customerId: string,
    tx: Prisma.TransactionClient,
  ): Promise<AccountSelected> {
    const sequence = await this.accountRepository.nextAccountSequence(tx);
    const accountNumber = withCheckDigit(sequence);
    return this.accountRepository.create(
      {
        type: AccountType.PAYMENT,
        accountNumber,
        customerId,
        currency: 'VND',
        status: AccountStatus.ACTIVE,
        balance: 0,
      },
      tx,
    );
  }

  async getAllCustomerAccounts(userId: string): Promise<AccountResponseDto[]> {
    const accountList = await this.accountRepository.findManyByUserId(userId);
    return accountList.map((item) => toAccountResponse(item));
  }

  async getCustomerAccountById(
    id: string,
    userId: string,
  ): Promise<AccountResponseDto> {
    const account = await this.accountRepository.findByIdForUser(id, userId);
    if (!account) {
      throw new AccountNotFound();
    }

    return toAccountResponse(account);
  }

  async lookupAccount(
    accountNumber: string,
  ): Promise<AccountLookupResponseDto> {
    const account =
      await this.accountRepository.findByAccountNumber(accountNumber);
    if (!account || account.status !== AccountStatus.ACTIVE) {
      throw new AccountNotFound();
    }

    return {
      accountNumber: account.accountNumber,
      accountName: toBankAccountName(account.customer.fullName),
    };
  }

  async getStatement(
    id: string,
    userId: string,
    query: StatementQueryDto,
  ): Promise<StatementResponseDto> {
    const period = resolveStatementPeriod(query.from, query.to);

    const account = await this.accountRepository.findByIdForUser(id, userId);

    if (!account) {
      throw new AccountNotFound();
    }

    const { total, entries, openingBalance, closingBalance } =
      await this.ledgerRepository.findStatement(
        account.id,
        period.start,
        period.endExclusive,
        getPrismaPagination(query),
      );

    return {
      accountNumber: account.accountNumber,
      currency: account.currency,
      from: period.from,
      to: period.to,
      openingBalance: openingBalance.toFixed(2),
      closingBalance: closingBalance.toFixed(2),
      entries: entries.map(toStatementEntry),
      meta: buildPaginationMeta(query, total),
    };
  }
}
