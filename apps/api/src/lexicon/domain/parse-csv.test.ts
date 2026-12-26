import { describe, expect, it } from 'vitest';
import { parseCsv } from './parse-csv.js';

const parse = (text: string) => [...parseCsv(text)].map((row) => Object.fromEntries(row));

describe('parseCsv', () => {
  it('reads rows by the names in the header and leaves out empty fields', () => {
    expect(parse('lemma,genus,plural\nTisch,m,Tische\nMilch,f,\n')).toEqual([
      { lemma: 'Tisch', genus: 'm', plural: 'Tische' },
      { lemma: 'Milch', genus: 'f' },
    ]);
  });

  it('reads commas, quotes and line breaks inside quotes', () => {
    expect(parse('a,b\r\n"x,y","say ""hi""\nthere"\r\n')).toEqual([
      { a: 'x,y', b: 'say "hi"\nthere' },
    ]);
  });

  it('reads a last line without a line break', () => {
    expect(parse('a,b\n1,2')).toEqual([{ a: '1', b: '2' }]);
    expect(parse('a,b\n1,')).toEqual([{ a: '1' }]);
  });

  it('refuses broken text', () => {
    expect(() => parse('a,b\n"open,2\n')).toThrow('Invalid CSV');
  });
});
