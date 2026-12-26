/** A quoted or a plain field, and what ends it. */
const FIELD = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y;

/** Reads comma-separated text with a header line. Empty fields are left out. */
export function* parseCsv(text: string): Generator<Map<string, string>> {
  let header: string[] | undefined;
  for (const fields of readLines(text)) {
    if (!header) {
      header = fields;
      continue;
    }
    const row = new Map<string, string>();
    for (const [index, name] of header.entries()) {
      const value = fields[index];
      if (value) row.set(name, value);
    }
    yield row;
  }
}

function* readLines(text: string): Generator<string[]> {
  let fields: string[] = [];
  let position = 0;
  while (position < text.length) {
    FIELD.lastIndex = position;
    const match = FIELD.exec(text);
    if (!match) throw new Error(`Invalid CSV at character ${String(position)}`);
    const [whole, quoted, plain = '', end] = match;
    fields.push(quoted?.replaceAll('""', '"') ?? plain);
    position += whole.length;
    if (end === ',' && position < text.length) continue;
    if (end === ',') fields.push('');
    yield fields;
    fields = [];
  }
}
