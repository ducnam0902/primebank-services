import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { AccountsModule } from '@/accounts/accounts.module';
import { AccountRepository } from '@/accounts/accounts.repository';

@Module({
  imports: [AccountsModule],
  controllers: [AdminController],
  providers: [AdminService, AccountRepository],
})
export class AdminModule {}
