const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BITS_PER_CHARACTER = 5;

/** RFC 4648 without padding, the format that authenticator apps read. */
export function toBase32(bytes: Uint8Array): string {
  const bits = Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('');
  const groups = bits.match(/.{1,5}/g) ?? [];
  return groups
    .map((group) => ALPHABET.charAt(Number.parseInt(group.padEnd(BITS_PER_CHARACTER, '0'), 2)))
    .join('');
}

/** `ABCDEFGH` becomes `ABCD-EFGH`, which is easier to copy by hand. */
export const inGroupsOfFour = (text: string, separator: string): string =>
  (text.match(/.{1,4}/g) ?? []).join(separator);
