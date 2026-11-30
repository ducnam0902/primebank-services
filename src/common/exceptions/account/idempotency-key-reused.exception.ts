import { HttpStatus } from '@nestjs/common';
import { BaseException } from '../base.exception';
import { ErrorCode } from '@/common/constants/error-codes.constant';

export class IdempotencyKeyReused extends BaseException {
  constructor() {
    super(
      ErrorCode.IDEMPOTENCY_KEY_REUSED,
      'Idempotency Key Reused',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
