import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class SelfTransferNotAllowed extends BaseException {
  constructor() {
    super(
      ErrorCode.SELF_TRANSFER_NOT_ALLOWED,
      'Self transfer not allowed',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
