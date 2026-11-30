export class DepositResponseDto {
  entryId!: string;
  accountNumber!: string;
  amount!: string;
  balanceAfter!: string;
  description!: string | null;
  createdAt!: Date;
}
