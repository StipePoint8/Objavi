import { InputError } from './validation';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Zagreb',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
function localParts(epoch: number) {
  const parts = Object.fromEntries(
    formatter.formatToParts(epoch).map((p) => [p.type, p.value]),
  );
  return {
    date: parts.year + '-' + parts.month + '-' + parts.day,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}
export function salonInstant(date: string, minute: number) {
  const wall = Date.parse(date + 'T00:00:00Z') + minute * 60000;
  const atWall = localParts(wall);
  const displayed =
    Date.parse(atWall.date + 'T00:00:00Z') + atWall.minute * 60000;
  const candidate = wall - (displayed - wall);
  const matches = [candidate - 3600000, candidate, candidate + 3600000].filter(
    (t) => {
      const p = localParts(t);
      return p.date === date && p.minute === minute;
    },
  );
  if (matches.length !== 1)
    throw new InputError(
      'Odabrano vrijeme nije jednoznačno zbog promjene sata. Odaberite drugi termin.',
    );
  return matches[0];
}
