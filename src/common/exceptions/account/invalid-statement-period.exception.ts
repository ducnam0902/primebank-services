import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class InvalidStatementPeriod extends BaseException {
  constructor() {
    super(
      ErrorCode.INVALID_STATEMENT_PERIOD,
      'Statement period must be between 1 and 90 days, with from <= to',
      HttpStatus.BAD_REQUEST,
    );
  }
}
