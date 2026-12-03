import { ErrorCode } from '@/common/constants/error-codes.constant';
import { BaseException } from '../base.exception';
import { HttpStatus } from '@nestjs/common';

export class TransferExpired extends BaseException {
  constructor() {
    super(
      ErrorCode.TRANSFER_EXPIRED,
      'Transfer expired',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
