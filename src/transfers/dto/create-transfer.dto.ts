import { IsAccountNumber } from '@/accounts/decorators/is-account-number.decorator';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  MAX_TRANSFER_AMOUNT,
  MIN_TRANSFER_AMOUNT,
} from '../constants/transfer.constant';
import { Transform } from 'class-transformer';

export class CreateTransferDto {
  @IsUUID('4')
  fromAccountId!: string;

  @IsAccountNumber()
  toAccountNumber!: string;

  @IsInt()
  @Min(MIN_TRANSFER_AMOUNT)
  @Max(MAX_TRANSFER_AMOUNT)
  amount!: number;

  @Transform(({ value }) => {
    const input: unknown = value;
    if (typeof input !== 'string') return input;
    const trimmed = input.trim();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}
