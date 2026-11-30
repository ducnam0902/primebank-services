import { LedgerEntrySelected } from '@/accounts/ledger.select';
import { DepositResponseDto } from '@/admin/dto/deposit-response.dto';

export function toDepositResponse(
  entry: LedgerEntrySelected,
  accountNumber: string,
): DepositResponseDto {
  return {
    entryId: entry.id,
    accountNumber,
    amount: entry.amount.toFixed(2),
    balanceAfter: entry.balanceAfter.toFixed(2),
    description: entry.description,
    createdAt: entry.createdAt,
  };
}
