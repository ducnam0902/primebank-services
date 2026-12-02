import { AccountsModule } from '@/accounts/accounts.module';
import { Module } from '@nestjs/common';
import { TransfersService } from './transfers.service';
import { TransferRepository } from './transfers.repository';

@Module({
  imports: [AccountsModule],
  providers: [TransfersService, TransferRepository],
  exports: [TransfersService],
})
export class TransfersModule {}
