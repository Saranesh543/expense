import { parseInputToPaise, formatPaiseToRupees, MoneyValidationError } from '../lib/utils/money';

describe('Money Utility', () => {
  describe('parseInputToPaise', () => {
    it('parses valid integer rupees', () => {
      expect(parseInputToPaise('1')).toBe(100);
      expect(parseInputToPaise('120')).toBe(12000);
      expect(parseInputToPaise(' 8420 ')).toBe(842000);
    });

    it('parses valid decimal rupees', () => {
      expect(parseInputToPaise('120.50')).toBe(12050);
      expect(parseInputToPaise('120.5')).toBe(12050);
      expect(parseInputToPaise('0.50')).toBe(50);
      expect(parseInputToPaise('.5')).toBe(50);
    });

    it('rejects excessive decimal precision', () => {
      expect(() => parseInputToPaise('120.505')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('120.505')).toThrow('Excessive decimal precision');
    });

    it('rejects zero amount', () => {
      expect(() => parseInputToPaise('0')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('0.00')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('000')).toThrow(MoneyValidationError);
    });

    it('rejects negative amount', () => {
      expect(() => parseInputToPaise('-1')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('-120.50')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('-0.50')).toThrow(MoneyValidationError);
    });

    it('rejects malformed input', () => {
      expect(() => parseInputToPaise('abc')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('120.50.50')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('1,200.50')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('₹120')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('')).toThrow(MoneyValidationError);
      expect(() => parseInputToPaise('   ')).toThrow(MoneyValidationError);
    });
    
    it('handles very large valid values safely', () => {
      // max safe integer is 9,007,199,254,740,991
      // representing 90 trillion INR
      expect(parseInputToPaise('90071992547409.91')).toBe(9007199254740991);
      expect(() => parseInputToPaise('90071992547410.00')).toThrow(MoneyValidationError);
    });
  });

  describe('formatPaiseToRupees', () => {
    it('formats valid paise', () => {
      expect(formatPaiseToRupees(100)).toBe('1.00');
      expect(formatPaiseToRupees(12050)).toBe('120.50');
      expect(formatPaiseToRupees(842000)).toBe('8420.00');
      expect(formatPaiseToRupees(50)).toBe('0.50');
      expect(formatPaiseToRupees(5)).toBe('0.05');
    });

    it('rejects negative paise', () => {
      expect(() => formatPaiseToRupees(-100)).toThrow(MoneyValidationError);
    });

    it('rejects fractional paise', () => {
      expect(() => formatPaiseToRupees(100.5)).toThrow(MoneyValidationError);
    });
  });
});
