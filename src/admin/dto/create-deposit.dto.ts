import { IsAccountNumber } from '@/accounts/decorators/is-account-number.decorator';
import { IsInt, IsOptional, Max, MaxLength, Min } from 'class-validator';
const MAX_DEPOSIT_AMOUNT = 1_000_000_000;

export class CreateDepositDto {
  @IsAccountNumber()
  accountNumber!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_DEPOSIT_AMOUNT)
  amount!: number;

  @MaxLength(255)
  @IsOptional()
  description!: string;
}
