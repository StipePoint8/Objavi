import { files, owner, salonForOwner, rows, failure } from '@/lib/server';
import { InputError } from '@/lib/validation';
import type { Media } from '@/lib/types';
export const dynamic = 'force-dynamic';
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const s = await salonForOwner(await owner());
    const m = (
      await rows<Media>(
        'SELECT * FROM media WHERE id=? AND salon_id=?',
        id,
        s.id,
      )
    )[0];
    if (!m) throw new InputError('Datoteka nije pronađena.', 404);
    if (m.demo) return Response.redirect(new URL(m.storageKey, request.url));
    const range = request.headers.get('range');
    const obj = await files().get(
      m.storageKey,
      range ? { range: new Headers({ range }) } : undefined,
    );
    if (!obj) throw new InputError('Datoteka nije pronađena.', 404);
    const headers = new Headers({
      'Content-Type': m.mime,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
      'Accept-Ranges': 'bytes',
    });
    let status = 200;
    if (obj.range && 'offset' in obj.range && obj.range.offset !== undefined) {
      const offset = obj.range.offset,
        length = obj.range.length || obj.size;
      headers.set(
        'Content-Range',
        'bytes ' + offset + '-' + (offset + length - 1) + '/' + obj.size,
      );
      headers.set('Content-Length', String(length));
      status = 206;
    } else headers.set('Content-Length', String(obj.size));
    return new Response(obj.body, { status, headers });
  } catch (e) {
    return failure(e);
  }
}
