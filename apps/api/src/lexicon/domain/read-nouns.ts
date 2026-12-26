export type Gender = 'MASCULINE' | 'FEMININE' | 'NEUTER';

export interface Noun {
  lemma: string;
  /** `null` in a verified noun means that it exists only in the plural. */
  gender: Gender | null;
  /** Empty in a verified noun means that it has no plural. */
  plurals: string[];
  status: 'VERIFIED' | 'UNVERIFIED';
}

const GENDERS = new Map<string, Gender>([
  ['m', 'MASCULINE'],
  ['f', 'FEMININE'],
  ['n', 'NEUTER'],
]);

/** Names, abbreviations and nouns with adjective endings (der Angestellte) are left out. */
const WORD_KINDS = new Set(['Substantiv', 'Substantiv,Zahlklassifikator']);

/** One word, also with hyphens. No articles, brackets or digits. */
const SINGLE_WORD = /^\p{L}+(-\p{L}+)*$/u;

/** Turns dictionary rows into nouns, one per gender. Anything unclear is not verified. */
export function readNouns(rows: Iterable<ReadonlyMap<string, string>>): Noun[] {
  const nouns = new Map<string, Noun>();
  for (const row of rows) {
    for (const noun of readRow(row)) {
      const key = JSON.stringify([noun.lemma, noun.gender, noun.plurals]);
      if (nouns.get(key)?.status !== 'VERIFIED') nouns.set(key, noun);
    }
  }
  return [...nouns.values()];
}

function readRow(row: ReadonlyMap<string, string>): Noun[] {
  const lemma = row.get('lemma') ?? '';
  if (!WORD_KINDS.has(row.get('pos') ?? '') || !SINGLE_WORD.test(lemma)) return [];

  const singulars = valuesOf(row, 'nominativ singular');
  const plurals = valuesOf(row, 'nominativ plural');
  if (singulars.length === 0 && plurals.length === 0) return [];

  const genders = valuesOf(row, 'genus').map((letter) => GENDERS.get(letter) ?? null);
  const isClear =
    plurals.every((plural) => SINGLE_WORD.test(plural)) &&
    (genders.length === 0
      ? singulars.length === 0
      : singulars.includes(lemma) &&
        !genders.includes(null) &&
        // The rows do not say which plural belongs to which gender.
        (genders.length === 1 || plurals.length <= 1));

  const status = isClear ? 'VERIFIED' : 'UNVERIFIED';
  return (genders.length === 0 ? [null] : genders).map((gender) => ({
    lemma,
    gender,
    plurals,
    status,
  }));
}

/** The dictionary numbers its variants: `genus`, `genus 1`, `genus 2`. */
function valuesOf(row: ReadonlyMap<string, string>, column: string): string[] {
  const values = [...row]
    .filter(([name]) => name === column || name.startsWith(`${column} `) || name === `${column}*`)
    .map(([, value]) => value.trim());
  return [...new Set(values)];
}
