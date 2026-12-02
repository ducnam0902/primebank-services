import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class TransferNotPending extends BaseException {
  constructor() {
    super(
      ErrorCode.TRANSFER_NOT_PENDING,
      'Transfer not pending',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
