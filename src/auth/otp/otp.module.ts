import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { UsersModule } from '@/users/users.module';
import { otpConfig } from '@/config';
import { OtpServices } from './otp.service';

@Module({
  imports: [UsersModule, ConfigModule.forFeature(otpConfig)],
  providers: [OtpServices],
  exports: [OtpServices],
})
export class OtpModule {}
