import { IsUUID, Matches } from 'class-validator';

export class ConfirmTransferDto {
  @IsUUID('4')
  verificationId!: string;

  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit number' })
  code!: string;
}
