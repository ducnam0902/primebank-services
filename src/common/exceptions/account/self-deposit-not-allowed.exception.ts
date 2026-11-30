import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class SelfDepositNotAllowed extends BaseException {
  constructor() {
    super(
      ErrorCode.SELF_DEPOSIT_NOT_ALLOWED,
      'Self deposit not allowed',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
