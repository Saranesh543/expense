export class MoneyValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MoneyValidationError';
  }
}

/**
 * Parses a user-input string representing INR into integer paise.
 * Rules:
 * - Must be a valid positive number
 * - Cannot be zero or negative
 * - Maximum of 2 decimal places (excessive precision is rejected, not rounded)
 * - Leading/trailing spaces are allowed but parsed
 *
 * @param input The string input (e.g., "120", "120.50", " 5.0 ")
 * @returns Integer paise (e.g., 12050)
 */
export function parseInputToPaise(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new MoneyValidationError('Input cannot be empty');
  }

  // Regex to match valid monetary input: optional sign, optional whole digits, optional dot and decimal digits
  // e.g., 100, 100.5, 100.50, .5, .50, -50
  const match = /^([+-]?\d*)(\.(\d+))?$/.exec(trimmed);
  
  if (!match || (!match[1] && !match[3]) || match[1] === '+' || match[1] === '-' || (match[1] === '' && !match[3])) {
    throw new MoneyValidationError('Invalid monetary format');
  }

  const [_, wholePart, __, decimalPart] = match;

  if (decimalPart && decimalPart.length > 2) {
    throw new MoneyValidationError('Excessive decimal precision');
  }

  const isNegative = wholePart.startsWith('-');
  const whole = wholePart && wholePart !== '+' && wholePart !== '-' && wholePart !== '' ? parseInt(wholePart, 10) : 0;
  
  if (isNegative || whole < 0 || Object.is(whole, -0)) {
    throw new MoneyValidationError('Negative amounts are not allowed');
  }

  const decimal = decimalPart ? decimalPart.padEnd(2, '0') : '00';
  const paise = (whole * 100) + parseInt(decimal, 10);

  if (paise <= 0) {
    throw new MoneyValidationError('Zero amount is not allowed');
  }

  if (!Number.isSafeInteger(paise)) {
    throw new MoneyValidationError('Amount exceeds maximum safe integer');
  }

  return paise;
}

/**
 * Formats integer paise to an INR display string.
 * @param paise Integer paise (e.g., 12050)
 * @returns Display string (e.g., "120.50")
 */
export function formatPaiseToRupees(paise: number): string {
  if (!Number.isInteger(paise) || paise < 0) {
    throw new MoneyValidationError('Invalid paise value');
  }

  const whole = Math.floor(paise / 100);
  const fraction = paise % 100;
  
  return `${whole}.${fraction.toString().padStart(2, '0')}`;
}
