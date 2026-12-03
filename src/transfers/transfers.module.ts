import { AccountsModule } from '@/accounts/accounts.module';
import { OtpModule } from '@/auth/otp/otp.module';
import { otpConfig } from '@/config';
import { EmailModule } from '@/email/email.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TransfersController } from './transfers.controller';
import { TransferRepository } from './transfers.repository';
import { TransfersService } from './transfers.service';

@Module({
  imports: [
    AccountsModule,
    OtpModule,
    EmailModule,
    ConfigModule.forFeature(otpConfig),
  ],
  controllers: [TransfersController],
  providers: [TransfersService, TransferRepository],
  exports: [TransfersService],
})
export class TransfersModule {}
