import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { AccountRepository } from './accounts.repository';
import { LedgerRepository } from './ledger.repository';
import { LedgerService } from './ledger.service';

@Module({
  controllers: [AccountsController],
  providers: [
    AccountsService,
    AccountRepository,
    LedgerRepository,
    LedgerService,
  ],
  exports: [AccountsService, LedgerService, AccountRepository],
})
export class AccountsModule {}
