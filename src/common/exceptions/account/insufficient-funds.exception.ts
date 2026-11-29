import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class InsufficientFunds extends BaseException {
  constructor() {
    super(
      ErrorCode.INSUFFICIENT_FUNDS,
      'Insufficient funds',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
