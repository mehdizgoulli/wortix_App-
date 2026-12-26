import { describe, expect, it } from 'vitest';
import { inGroupsOfFour, toBase32 } from './base32.js';

describe('toBase32', () => {
  // Test vectors from RFC 4648, section 10, without the padding.
  it.each([
    ['', ''],
    ['f', 'MY'],
    ['fo', 'MZXQ'],
    ['foo', 'MZXW6'],
    ['foob', 'MZXW6YQ'],
    ['fooba', 'MZXW6YTB'],
    ['foobar', 'MZXW6YTBOI'],
  ])('encodes "%s"', (text, encoded) => {
    expect(toBase32(Buffer.from(text))).toBe(encoded);
  });
});

describe('inGroupsOfFour', () => {
  it('splits a long code', () => {
    expect(inGroupsOfFour('ABCDEFGHIJ', '-')).toBe('ABCD-EFGH-IJ');
  });
});
