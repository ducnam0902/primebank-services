import { LedgerEntrySelected } from '@/accounts/ledger.select';
import { TransferDetailSelected, TransferSelected } from './transfers.select';
import {
  AccountStatus,
  LedgerEntryType,
  OtpPurpose,
  Prisma,
  TransferStatus,
} from '@/generated/prisma/client';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { TransferRepository } from './transfers.repository';
import { TransferNotFound } from '@/common/exceptions/transfer/transfer-not-found.exception';
import { TransferNotPending } from '@/common/exceptions/transfer/transfer-not-pending.exception';
import { LedgerService } from '@/accounts/ledger.service';
import { EmailService } from '@/email/email.service';
import { AccountRepository } from '@/accounts/accounts.repository';
import { OtpServices } from '@/auth/otp/otp.service';
import { PrismaService } from '@/database/prisma.service';
import { otpConfig } from '@/config';
import type { ConfigType } from '@nestjs/config';
import { AuthenticatedUser } from '@/auth/types/jwt-payload.type';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { CreateTransferResponseDto } from './dto/create-transfer-response.dto';
import { AccountNotFound } from '@/common/exceptions/account/account-not-found.exception';
import { AccountNotActive } from '@/common/exceptions/account/account-not-active.exception';
import { SelfTransferNotAllowed } from '@/common/exceptions/transfer/self-transfer-not-allowed.exception';
import { InsufficientFunds } from '@/common/exceptions/account/insufficient-funds.exception';
import { buildTransferReference } from './utils/reference-number.util';
import { OtpResendLimitReached } from '@/common/exceptions/otp/otp-resend-limit-reached.exception';
import { isIdempotencyKeyConflict } from '@/common/utils/prisma-error.util';
import { VerificationDto } from '@/auth/dto/verification-response.dto';
import { buildOtpResponse, maskEmail } from '@/auth/otp/otp.util';
import {
  toConfirmTransferResponse,
  toCreateTransferResponse,
  toTransferDetail,
  toTransferListItem,
} from './utils/transfers.mapper';
import { IdempotencyKeyReused } from '@/common/exceptions/account/idempotency-key-reused.exception';
import { TransferExpired } from '@/common/exceptions/transfer/transfer-expired.exception';
import {
  DAILY_TRANSFER_LIMIT,
  PENDING_TRANSFER_TTL_MINUTES,
} from './constants/transfer.constant';
import { InvalidOrExpiredCode } from '@/common/exceptions/otp/invalid-or-expired-code.exception';
import { OtpAttemptsExceeded } from '@/common/exceptions/otp/otp-attempts-exceeded.exception';
import { ConfirmTransferDto } from './dto/confirm-transfer.dto';
import { ConfirmTransferResponseDto } from './dto/confirm-transfer-response.dto';
import { OtpResendTooSoon } from '@/common/exceptions/otp/otp-resend-too-soon.exception';
import { TransferOtpLimitReached } from '@/common/exceptions/transfer/transfer-otp-limit-reached.exception';
import { assertNever } from '@/common/utils/assert-never.util';
import {
  TransferDetailDto,
  TransferListItemDto,
} from './dto/transfer-view.dto';
import {
  buildPaginatedResult,
  getPrismaPagination,
} from '@/common/utils/pagination.util';
import { ListTransfersQueryDto } from './dto/list-transfers-query.dto';
import { PaginatedResult } from '@/common/interfaces/paginated-result.interface';
import {
  currentVnDayRange,
  resolveDateRange,
} from '@/accounts/utils/statement-period.util';
import { TransferDailyLimitExceeded } from '@/common/exceptions/transfer/transfer-daily-limit-exceeded.exception';
export interface ExecutedTransfer {
  transfer: TransferSelected;
  debitEntry: LedgerEntrySelected;
  creditEntry: LedgerEntrySelected;
}

@Injectable()
export class TransfersService {
  private readonly logger = new Logger(TransfersService.name);
  constructor(
    @Inject(otpConfig.KEY)
    private readonly otpCfg: ConfigType<typeof otpConfig>,
    private readonly prisma: PrismaService,
    private readonly transferRepository: TransferRepository,
    private readonly accountRepository: AccountRepository,
    private readonly ledgerService: LedgerService,
    private readonly otpService: OtpServices,
    private readonly emailService: EmailService,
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
  async createTransfer(
    user: AuthenticatedUser,
    dto: CreateTransferDto,
    idempotencyKey: string,
  ): Promise<CreateTransferResponseDto> {
    const existing =
      await this.transferRepository.findByIdempotencyKey(idempotencyKey);
    if (existing) return this.replayTransfer(existing, user, dto);

    const fromAccount = await this.accountRepository.findByIdForUser(
      dto.fromAccountId,
      user.id,
    );
    if (!fromAccount) throw new AccountNotFound();
    if (fromAccount.status !== AccountStatus.ACTIVE) {
      throw new AccountNotActive();
    }

    const toAccount = await this.accountRepository.findForTransfer(
      dto.toAccountNumber,
    );
    if (!toAccount || toAccount.status !== AccountStatus.ACTIVE) {
      throw new AccountNotFound();
    }
    if (toAccount.id === fromAccount.id) throw new SelfTransferNotAllowed();

    const amount = new Prisma.Decimal(dto.amount);
    if (fromAccount.balance.lt(amount)) throw new InsufficientFunds();

    let created: {
      transfer: TransferDetailSelected;
      code: string;
      otpId: string;
      otpExpiresAt: Date;
    };
    try {
      created = await this.prisma.$transaction(async (tx) => {
        await this.accountRepository.lockForUpdate(tx, fromAccount.id);
        await this.assertWithinDailyLimit(tx, fromAccount.id, amount);

        const sequence =
          await this.transferRepository.nextReferenceSequence(tx);
        const transfer = await this.transferRepository.create(tx, {
          referenceNumber: buildTransferReference(sequence),
          fromAccountId: fromAccount.id,
          toAccountId: toAccount.id,
          amount,
          description: dto.description ?? null,
          idempotencyKey,
        });

        const result = await this.otpService.issueTransferOtp(
          user.id,
          transfer.id,
          tx,
        );
        if (!result.issued) {
          if (result.reason === 'HOURLY_LIMIT') {
            throw new OtpResendLimitReached(result.retryAfterSeconds);
          }
          throw new InternalServerErrorException(
            'Failed to issue transfer OTP',
          );
        }
        return {
          transfer,
          code: result.code,
          otpId: result.otp.id,
          otpExpiresAt: result.otp.expiresAt,
        };
      });
    } catch (error: unknown) {
      if (!isIdempotencyKeyConflict(error)) throw error;
      const row =
        await this.transferRepository.findByIdempotencyKey(idempotencyKey);
      if (!row) {
        throw new InternalServerErrorException(
          'Idempotency conflict without stored transfer',
        );
      }
      return this.replayTransfer(row, user, dto);
    }

    try {
      await this.emailService.sendTransferCode({
        email: user.email,
        code: created.code,
        verificationId: created.otpId,
        expiresInMinutes: Math.ceil(this.otpCfg.otpTtlSeconds / 60),
        referenceNumber: created.transfer.referenceNumber,
        amount: created.transfer.amount.toFixed(2),
        toAccountNumber: created.transfer.toAccount.accountNumber,
      });
    } catch (error: unknown) {
      this.logger.error('Send transfer OTP email failed', {
        transferId: created.transfer.id,
        verificationId: created.otpId,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    const verification: VerificationDto = {
      verificationId: created.otpId,
      maskedEmail: maskEmail(user.email),
      expiresIn: Math.max(
        0,
        Math.floor((created.otpExpiresAt.getTime() - Date.now()) / 1000),
      ),
      resendAfter: this.otpCfg.otpResendCooldownSeconds,
    };
    return toCreateTransferResponse(created.transfer, verification);
  }

  private async replayTransfer(
    existing: TransferDetailSelected,
    user: AuthenticatedUser,
    dto: CreateTransferDto,
  ): Promise<CreateTransferResponseDto> {
    const isSameRequest =
      existing.fromAccount.customer.userId === user.id &&
      existing.fromAccountId === dto.fromAccountId &&
      existing.toAccount.accountNumber === dto.toAccountNumber &&
      existing.amount.equals(dto.amount) &&
      existing.description === (dto.description ?? null);
    if (!isSameRequest) throw new IdempotencyKeyReused();

    let verification: VerificationDto | null = null;
    if (existing.status === TransferStatus.PENDING) {
      const otp = await this.otpService.findLatestTransferOtp(existing.id);
      if (otp) {
        const readyAt =
          otp.createdAt.getTime() + this.otpCfg.otpResendCooldownSeconds * 1000;
        verification = buildOtpResponse(
          otp,
          user.email,
          Math.max(0, Math.ceil((readyAt - Date.now()) / 1000)),
        );
      }
    }
    return toCreateTransferResponse(existing, verification);
  }
  private async failIfExpired(transfer: {
    id: string;
    createdAt: Date;
  }): Promise<void> {
    const expiresAt =
      transfer.createdAt.getTime() + PENDING_TRANSFER_TTL_MINUTES * 60_000;
    if (Date.now() < expiresAt) return;
    await this.transferRepository.markFailed(transfer.id); // ngoài transaction
    throw new TransferExpired();
  }

  private async toCompletedResponse(
    transfer: TransferDetailSelected,
  ): Promise<ConfirmTransferResponseDto> {
    const balanceAfter = await this.transferRepository.findDebitBalanceAfter(
      transfer.id,
    );
    if (!balanceAfter) {
      throw new InternalServerErrorException(
        'Completed transfer without debit entry',
      );
    }
    return toConfirmTransferResponse(transfer, balanceAfter);
  }

  private async recoverConfirmFailure(
    error: unknown,
    userId: string,
    transfer: TransferDetailSelected,
  ): Promise<ConfirmTransferResponseDto> {
    if (
      error instanceof InvalidOrExpiredCode ||
      error instanceof OtpAttemptsExceeded ||
      error instanceof TransferNotPending
    ) {
      const latest = await this.transferRepository.findOwned(
        userId,
        transfer.id,
      );
      if (latest?.status === TransferStatus.COMPLETED) {
        return this.toCompletedResponse(latest);
      }
      if (
        !(error instanceof TransferNotPending) &&
        (await this.otpService.isTransferOtpExhausted(transfer.id))
      ) {
        await this.transferRepository.markFailed(transfer.id);
      }
    } else if (
      error instanceof InsufficientFunds ||
      error instanceof AccountNotActive
    ) {
      await this.transferRepository.markFailed(transfer.id);
    }
    throw error;
  }

  async confirmTransfer(
    user: AuthenticatedUser,
    transferId: string,
    dto: ConfirmTransferDto,
  ): Promise<ConfirmTransferResponseDto> {
    const transfer = await this.transferRepository.findOwned(
      user.id,
      transferId,
    );
    if (!transfer) throw new TransferNotFound();
    if (transfer.status === TransferStatus.COMPLETED)
      return this.toCompletedResponse(transfer);
    if (transfer.status !== TransferStatus.PENDING)
      throw new TransferNotPending();
    await this.failIfExpired(transfer);

    try {
      const otp = await this.otpService.verifyOtp(
        dto.verificationId,
        OtpPurpose.TRANSFER_CONFIRMATION,
        dto.code,
        transfer.id,
      );
      const executed = await this.prisma.$transaction(async (tx) => {
        if (!(await this.otpService.consume(otp.id, tx)))
          throw new InvalidOrExpiredCode();
        return this.executeTransfer(tx, transfer.id);
      });
      return toConfirmTransferResponse(
        {
          ...transfer,
          status: executed.transfer.status,
          updatedAt: executed.transfer.updatedAt,
        },
        executed.debitEntry.balanceAfter,
      );
    } catch (error: unknown) {
      return this.recoverConfirmFailure(error, user.id, transfer);
    }
  }

  async resendTransferOtp(
    user: AuthenticatedUser,
    transferId: string,
  ): Promise<VerificationDto> {
    const transfer = await this.transferRepository.findOwned(
      user.id,
      transferId,
    );
    if (!transfer) throw new TransferNotFound();
    if (transfer.status !== TransferStatus.PENDING)
      throw new TransferNotPending();
    await this.failIfExpired(transfer);

    const result = await this.prisma.$transaction((tx) =>
      this.otpService.issueTransferOtp(user.id, transfer.id, tx),
    );
    if (!result.issued) {
      switch (result.reason) {
        case 'COOLDOWN':
          throw new OtpResendTooSoon(result.retryAfterSeconds);
        case 'HOURLY_LIMIT':
          throw new OtpResendLimitReached(result.retryAfterSeconds);
        case 'TRANSFER_LIMIT':
          throw new TransferOtpLimitReached();
        default:
          return assertNever(result);
      }
    }

    try {
      await this.emailService.sendTransferCode({
        email: user.email,
        code: result.code,
        verificationId: result.otp.id,
        expiresInMinutes: Math.ceil(this.otpCfg.otpTtlSeconds / 60),
        referenceNumber: transfer.referenceNumber,
        amount: transfer.amount.toFixed(2),
        toAccountNumber: transfer.toAccount.accountNumber,
      });
    } catch (error: unknown) {
      this.logger.error('Resend transfer OTP email failed', {
        transferId: transfer.id,
        verificationId: result.otp.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return buildOtpResponse(
      result.otp,
      user.email,
      this.otpCfg.otpResendCooldownSeconds,
    );
  }

  private async ownAccountIds(userId: string): Promise<string[]> {
    return (await this.accountRepository.findManyByUserId(userId)).map(
      (a) => a.id,
    );
  }

  async listTransfers(
    user: AuthenticatedUser,
    query: ListTransfersQueryDto,
  ): Promise<PaginatedResult<TransferListItemDto>> {
    const range = resolveDateRange(query.from, query.to);
    const ids = await this.ownAccountIds(user.id);
    const now = new Date();
    const { items, total } = await this.transferRepository.findPageForAccounts(
      ids,
      {
        direction: query.direction,
        status: query.status,
        createdFrom: range.start,
        createdBefore: range.endExclusive,
      },
      getPrismaPagination(query),
      now,
    );
    const own = new Set(ids);
    return buildPaginatedResult(
      items.map((i) => toTransferListItem(i, own, now)),
      query,
      total,
    );
  }

  async getTransfer(
    user: AuthenticatedUser,
    transferId: string,
  ): Promise<TransferDetailDto> {
    const ids = await this.ownAccountIds(user.id);
    const transfer = await this.transferRepository.findVisibleById(
      ids,
      transferId,
    );
    if (!transfer) throw new TransferNotFound();
    const own = new Set(ids);
    const ownAccountId = own.has(transfer.fromAccountId)
      ? transfer.fromAccountId
      : transfer.toAccountId;
    const balanceAfter =
      transfer.status === TransferStatus.COMPLETED
        ? await this.transferRepository.findBalanceAfter(
            transfer.id,
            ownAccountId,
          )
        : null;
    return toTransferDetail(transfer, own, balanceAfter, new Date());
  }

  private async assertWithinDailyLimit(
    tx: Prisma.TransactionClient,
    accountId: string,
    amount: Prisma.Decimal,
  ): Promise<void> {
    const now = new Date();
    const used = await this.transferRepository.sumOutgoingForDay(
      tx,
      accountId,
      currentVnDayRange(now),
      now,
    );
    const limit = new Prisma.Decimal(DAILY_TRANSFER_LIMIT);
    if (used.plus(amount).gt(limit)) {
      const remaining = limit.gt(used)
        ? limit.minus(used)
        : new Prisma.Decimal(0);
      throw new TransferDailyLimitExceeded({
        limit: limit.toFixed(2),
        used: used.toFixed(2),
        remaining: remaining.toFixed(2),
      });
    }
  }
}
