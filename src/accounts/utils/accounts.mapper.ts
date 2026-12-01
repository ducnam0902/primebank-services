import { AccountSelected } from '../accounts.select';
import { ENTRY_DIRECTION } from '../constants/ledger.constant';
import { AccountResponseDto } from '../dto/account-response.dto';
import { StatementEntryDto } from '../dto/statement-response.dto';
import { LedgerEntrySelected } from '../ledger.select';

export function toAccountResponse(
  account: AccountSelected,
): AccountResponseDto {
  return {
    id: account.id,
    accountNumber: account.accountNumber,
    type: account.type,
    currency: account.currency,
    status: account.status,
    balance: account.balance.toFixed(2),
    createdAt: account.createdAt,
  };
}

export function toBankAccountName(fullName: string): string {
  return fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function toStatementEntry(
  entry: LedgerEntrySelected,
): StatementEntryDto {
  return {
    id: entry.id,
    type: entry.type,
    direction: ENTRY_DIRECTION[entry.type],
    amount: entry.amount.toFixed(2),
    balanceAfter: entry.balanceAfter.toFixed(2),
    description: entry.description,
    transferId: entry.transferId,
    createdAt: entry.createdAt,
  };
}
