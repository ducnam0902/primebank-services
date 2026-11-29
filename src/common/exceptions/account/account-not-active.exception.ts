import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class AccountNotActive extends BaseException {
  constructor() {
    super(
      ErrorCode.ACCOUNT_NOT_ACTIVE,
      'Account not active',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
