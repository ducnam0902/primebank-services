import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class TransferOtpLimitReached extends BaseException {
  constructor() {
    super(
      ErrorCode.TRANSFER_OTP_LIMIT_REACHED,
      'Transfer otp limit reached',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
