import { InvalidStatementPeriod } from '@/common/exceptions/account/invalid-statement-period.exception';

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const VN_UTC_OFFSET = '+07:00';
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_PERIOD_DAYS = 30;
const MAX_PERIOD_DAYS = 90;

export interface StatementPeriod {
  from: string;
  to: string;
  start: Date;
  endExclusive: Date;
}

const vnDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: VN_TIME_ZONE,
});

function toVnDateString(instant: Date): string {
  return vnDateFormatter.format(instant);
}

function startOfVnDay(date: string): Date {
  return new Date(`${date}T00:00:00${VN_UTC_OFFSET}`);
}

function addDays(instant: Date, days: number): Date {
  return new Date(instant.getTime() + days * DAY_MS);
}

export function resolveStatementPeriod(
  fromInput: string | undefined,
  toInput: string | undefined,
  now: Date = new Date(),
): StatementPeriod {
  const to = toInput ?? toVnDateString(now);
  const from =
    fromInput ??
    toVnDateString(addDays(startOfVnDay(to), -(DEFAULT_PERIOD_DAYS - 1)));

  const start = startOfVnDay(from);
  const endExclusive = addDays(startOfVnDay(to), 1);

  const days = (endExclusive.getTime() - start.getTime()) / DAY_MS;
  if (days < 1 || days > MAX_PERIOD_DAYS) {
    throw new InvalidStatementPeriod();
  }

  return { from, to, start, endExclusive };
}

export interface DateRange {
  start?: Date;
  endExclusive?: Date;
}

export function resolveDateRange(
  fromInput: string | undefined,
  toInput: string | undefined,
): DateRange {
  const start = fromInput ? startOfVnDay(fromInput) : undefined;
  const endExclusive = toInput ? addDays(startOfVnDay(toInput), 1) : undefined;
  if (start && endExclusive && start >= endExclusive) {
    throw new InvalidStatementPeriod();
  }
  return { start, endExclusive };
}

export function currentVnDayRange(now: Date = new Date()): {
  start: Date;
  endExclusive: Date;
} {
  const start = startOfVnDay(toVnDateString(now));
  return { start, endExclusive: addDays(start, 1) };
}
