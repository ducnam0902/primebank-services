import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class TransferNotFound extends BaseException {
  constructor() {
    super(
      ErrorCode.TRANSFER_NOT_FOUND,
      'Transfer not found',
      HttpStatus.NOT_FOUND,
    );
  }
}
