const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'NineTeen'.replace('T', 't'),
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones > 0 ? `${TENS[tens]} ${ONES[ones]}` : TENS[tens];
}

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

/**
 * Converts a numeric string (e.g. "18000" or "18,000") into English Rupees words
 * matching Pakistani banking conventions (e.g., "Eighteen Thousand Rupees").
 */
export function numberToRupeesWords(raw: string): string {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned) return '';

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return '';

  const whole = Math.floor(num);
  const paisa = Math.round((num - whole) * 100);

  if (whole === 0 && paisa === 0) return 'Zero Rupees';

  const parts: string[] = [];
  let rem = whole;

  const crore = Math.floor(rem / 10_000_000);
  rem %= 10_000_000;
  if (crore > 0) {
    parts.push(`${threeDigitsToWords(crore)} Crore`);
  }

  const lakh = Math.floor(rem / 100_000);
  rem %= 100_000;
  if (lakh > 0) {
    parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  }

  const thousand = Math.floor(rem / 1_000);
  rem %= 1_000;
  if (thousand > 0) {
    parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  }

  if (rem > 0) {
    parts.push(threeDigitsToWords(rem));
  }

  const rupeeText = parts.length > 0 ? `${parts.join(' ')} Rupees` : '';
  if (paisa > 0) {
    const paisaText = `${twoDigitsToWords(paisa)} Paisa`;
    return rupeeText ? `${rupeeText} and ${paisaText}` : paisaText;
  }

  return rupeeText;
}
