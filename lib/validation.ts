export class InputError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function textValue(v: unknown, label: string, max = 160, min = 1) {
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max)
    throw new InputError(label + ' nije ispravno unesen.');
  return v.trim();
}
export function integerValue(
  v: unknown,
  label: string,
  min: number,
  max: number,
) {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max)
    throw new InputError(label + ' je izvan dopuštenog raspona.');
  return v;
}
export function dateValue(v: unknown) {
  const s = textValue(v, 'Datum', 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
    Number(s.slice(0, 4)) < 2020 ||
    Number(s.slice(0, 4)) > 2100 ||
    !Number.isFinite(Date.parse(s + 'T12:00:00Z')) ||
    new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) !== s
  )
    throw new InputError('Datum mora biti valjan (GGGG-MM-DD).');
  return s;
}
export function minuteValue(v: unknown) {
  const s = textValue(v, 'Vrijeme', 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))
    throw new InputError('Vrijeme mora biti u obliku 09:30.');
  const n = Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  if (n % 15)
    throw new InputError('Odaberite vrijeme u razmacima od 15 minuta.');
  return n;
}
export function allowed<T extends string>(
  v: unknown,
  values: readonly T[],
  label: string,
): T {
  if (!values.includes(v as T)) throw new InputError(label + ' nije podržan.');
  return v as T;
}
export function bookingUrl(v: unknown) {
  const s = textValue(v, 'Poveznica', 500, 0);
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password) throw Error();
    return u.toString();
  } catch {
    throw new InputError('Unesite ispravnu HTTPS poveznicu za rezervacije.');
  }
}
export function parseCsv(input: string) {
  const delimiter = input.split(/\r?\n/)[0].includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [],
    value = '',
    quoted = false;
  const s = input.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if (quoted && s[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === delimiter && !quoted) {
      row.push(value.trim());
      value = '';
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = '';
    } else value += c;
  }
  if (quoted) throw new InputError('CSV sadrži nezatvorene navodnike.');
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2 || rows.length > 201)
    throw new InputError('CSV treba sadržavati zaglavlje i 1–200 termina.');
  const headers = rows.shift()!.map((x) => x.toLowerCase());
  const required = [
    'datum',
    'pocetak',
    'kraj',
    'klijent',
    'usluga',
    'djelatnik',
  ];
  if (required.some((x) => !headers.includes(x)))
    throw new InputError(
      'Upotrijebite predložak: datum,pocetak,kraj,klijent,telefon,usluga,djelatnik.',
    );
  return rows.map((cells) => {
    const get = (key: string) => cells[headers.indexOf(key)] || '';
    return {
      date: get('datum'),
      start: get('pocetak'),
      end: get('kraj'),
      client: get('klijent'),
      phone: get('telefon'),
      service: get('usluga'),
      staff: get('djelatnik'),
      reviewed: false,
    };
  });
}
