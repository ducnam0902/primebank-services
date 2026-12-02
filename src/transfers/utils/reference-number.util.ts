const dateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: '2-digit',
  month: '2-digit',
  day: '2-digit',
});

const SEQUENCE_DIGITS = 10;

export function buildTransferReference(
  sequence: string,
  now: Date = new Date(),
): string {
  if (!/^\d+$/.test(sequence) || sequence.length > SEQUENCE_DIGITS) {
    throw new Error(`Invalid transfer sequence: ${sequence}`);
  }
  const p = Object.fromEntries(
    dateParts.formatToParts(now).map((x) => [x.type, x.value]),
  );
  return `PB${p.year}${p.month}${p.day}${sequence.padStart(SEQUENCE_DIGITS, '0')}`;
}
