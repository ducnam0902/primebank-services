import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export interface DailyLimitDetails {
  limit: string;
  used: string;
  remaining: string;
}

export class TransferDailyLimitExceeded extends BaseException {
  constructor(details: DailyLimitDetails) {
    super(
      ErrorCode.TRANSFER_DAILY_LIMIT_EXCEEDED,
      'Daily transfer limit exceeded',
      HttpStatus.UNPROCESSABLE_ENTITY,
      details,
    );
  }
}
