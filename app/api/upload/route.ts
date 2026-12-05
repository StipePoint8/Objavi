import {
  db,
  files,
  owner,
  salonForOwner,
  sameOrigin,
  failure,
} from '@/lib/server';
import { InputError, textValue } from '@/lib/validation';
export const dynamic = 'force-dynamic';
const max = 20 * 1024 * 1024;
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const s = await salonForOwner(await owner());
    if (!files())
      throw new InputError('Prijenos datoteka trenutačno nije dostupan.', 503);
    if (request.headers.get('x-media-permission') !== 'confirmed')
      throw new InputError('Potvrdite da smijete koristiti ovaj sadržaj.');
    if (Number(request.headers.get('content-length') || 0) > max)
      throw new InputError('Datoteka može imati najviše 20 MB.', 413);
    const reader = request.body?.getReader();
    if (!reader) throw new InputError('Datoteka nedostaje.');
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new InputError('Datoteka može imati najviše 20 MB.', 413);
      }
      chunks.push(value);
    }
    if (size < 12) throw new InputError('Datoteka nije valjana.');
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const ascii = (a: number, b: number) =>
      String.fromCharCode(...bytes.slice(a, b));
    let mime = '';
    if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
      mime = 'image/jpeg';
    else if (bytes[0] === 137 && ascii(1, 4) === 'PNG') mime = 'image/png';
    else if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP')
      mime = 'image/webp';
    else if (ascii(4, 8) === 'ftyp') {
      const brand = ascii(8, 12);
      if (['avif', 'avis'].includes(brand)) mime = 'image/avif';
      else if (['heic', 'heix', 'mif1'].includes(brand))
        throw new InputError(
          'Spremite HEIC fotografiju kao JPG ili PNG pa je dodajte.',
        );
      else if (['isom', 'iso2', 'mp41', 'mp42', 'qt  ', 'M4V '].includes(brand))
        mime = 'video/mp4';
    } else if (
      bytes[0] === 26 &&
      bytes[1] === 69 &&
      bytes[2] === 223 &&
      bytes[3] === 163
    )
      mime = 'video/webm';
    if (!mime)
      throw new InputError(
        'Dodajte JPG, PNG, WebP, AVIF, MP4, MOV ili WebM datoteku.',
      );
    const name = textValue(
        decodeURIComponent(request.headers.get('x-file-name') || 'Moj rad'),
        'Naziv',
        180,
      ),
      id = crypto.randomUUID(),
      key = s.id + '/' + id;
    await files().put(key, bytes, { httpMetadata: { contentType: mime } });
    try {
      await db()
        .prepare(
          'INSERT INTO media (id,salon_id,name,mime,size,storage_key,demo,created_at) VALUES (?,?,?,?,?,?,?,?)',
        )
        .bind(id, s.id, name, mime, size, key, 0, new Date().toISOString())
        .run();
    } catch (e) {
      await files().delete(key);
      throw e;
    }
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    return failure(e);
  }
}
