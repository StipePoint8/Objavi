import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '@/app/chatgpt-auth';
import { InputError } from './validation';
import {
  localToday,
  type Salon,
  type StudioData,
  type Appointment,
} from './types';
export function db() {
  if (!env.DB) throw new InputError('Spremanje trenutačno nije dostupno.', 503);
  return env.DB;
}
export function files() {
  return env.FILES;
}
export async function owner() {
  const u = await getChatGPTUser();
  if (!u) throw new InputError('Prijavite se za pristup salonu.', 401);
  return u.userId;
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin)
    throw new InputError('Zahtjev nije poslan iz ove aplikacije.', 403);
}
export function camel<T>(v: unknown): T {
  return Object.fromEntries(
    Object.entries(v as Record<string, unknown>).map(([k, val]) => [
      k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()),
      val,
    ]),
  ) as T;
}
export async function rows<T>(sql: string, ...values: unknown[]) {
  return (
    await db()
      .prepare(sql)
      .bind(...values)
      .all()
  ).results.map(camel<T>);
}
export async function salonForOwner(ownerId: string) {
  let salon = (
    await rows<Salon & { seeded: number }>(
      'SELECT * FROM salons WHERE owner_id = ?',
      ownerId,
    )
  )[0];
  if (!salon) {
    await db()
      .prepare(
        'INSERT OR IGNORE INTO salons (id, owner_id, name, owner_name, city) VALUES (?, ?, ?, ?, ?)',
      )
      .bind(crypto.randomUUID(), ownerId, 'Studio Primjer', 'Mila', 'Zagreb')
      .run();
    salon = (
      await rows<Salon & { seeded: number }>(
        'SELECT * FROM salons WHERE owner_id = ?',
        ownerId,
      )
    )[0];
  }
  if (!salon.seeded) await seed(salon);
  return salon;
}
function slotStatement(a: Appointment, ignore = false) {
  const minutes = Array.from(
    { length: (a.end - a.start) / 15 },
    (_, i) => a.start + i * 15,
  );
  return db()
    .prepare(
      'INSERT ' +
        (ignore ? 'OR IGNORE ' : '') +
        'INTO occupancy (salon_id,staff_id,date,minute,appointment_id) VALUES ' +
        minutes.map(() => '(?,?,?,?,?)').join(','),
    )
    .bind(...minutes.flatMap((m) => [a.salonId, a.staffId, a.date, m, a.id]));
}
export function appointmentStatements(a: Appointment, ignore = false) {
  return [
    db()
      .prepare(
        'INSERT ' +
          (ignore ? 'OR IGNORE ' : '') +
          'INTO appointments (id,salon_id,client,phone,service_id,staff_id,date,start,end,status,price,source,demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      )
      .bind(
        a.id,
        a.salonId,
        a.client,
        a.phone,
        a.serviceId,
        a.staffId,
        a.date,
        a.start,
        a.end,
        a.status,
        a.price,
        a.source,
        a.demo,
      ),
    slotStatement(a, ignore),
  ];
}
export { slotStatement };
async function seed(s: Salon) {
  const p = s.id;
  const created = new Date().toISOString();
  const today = localToday();
  const q = [
    db()
      .prepare(
        'INSERT OR IGNORE INTO services (id,salon_id,name,price,duration,category) VALUES (?,?,?,?,?,?),(?,?,?,?,?,?),(?,?,?,?,?,?)',
      )
      .bind(
        p + '-polish',
        p,
        'Trajni lak',
        3500,
        60,
        'nails',
        p + '-gel',
        p,
        'Gel nadogradnja',
        4800,
        90,
        'nails',
        p + '-hair',
        p,
        'Šišanje i feniranje',
        4200,
        60,
        'hair',
      ),
    db()
      .prepare(
        'INSERT OR IGNORE INTO staff (id,salon_id,name,category) VALUES (?,?,?,?),(?,?,?,?)',
      )
      .bind(p + '-mila', p, 'Mila', 'nails', p + '-iva', p, 'Iva', 'hair'),
    db()
      .prepare(
        'INSERT OR IGNORE INTO media (id,salon_id,name,mime,size,storage_key,demo,created_at) VALUES (?,?,?,?,?,?,?,?),(?,?,?,?,?,?,?,?)',
      )
      .bind(
        p + '-nails',
        p,
        'Nude detalji — ilustrativni primjer',
        'image/png',
        0,
        '/images/manicure-demo.png',
        1,
        created,
        p + '-waves',
        p,
        'Meki valovi — ilustrativni primjer',
        'image/png',
        0,
        '/images/hair-demo.png',
        1,
        created,
      ),
    db()
      .prepare(
        'INSERT OR IGNORE INTO drafts (id,salon_id,media_id,service_id,title,caption,layout,status,scheduled_for,demo,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?),(?,?,?,?,?,?,?,?,?,?,?)',
      )
      .bind(
        p + '-draft1',
        p,
        p + '-nails',
        p + '-polish',
        'Detalji koji se pamte.',
        'Primjer sadržaja: nježni tonovi i uredan završetak. Trajni lak · 35 € · Studio Primjer, Zagreb. Provjerite slobodne termine.',
        'editorial',
        'draft',
        '',
        1,
        created,
        p + '-draft2',
        p,
        p + '-waves',
        p + '-hair',
        'Dobar dan za novu frizuru.',
        'Primjer sadržaja: meki valovi i svjež završetak. Šišanje i feniranje · 42 € · Studio Primjer, Zagreb.',
        'minimal',
        'draft',
        '',
        1,
        created,
      ),
  ];
  for (const [i, client, serviceId, staffId, start, duration, price] of [
    [1, 'Klijentica A', p + '-polish', p + '-mila', 540, 60, 3500],
    [2, 'Klijentica B', p + '-hair', p + '-iva', 690, 60, 4200],
    [3, 'Klijentica C', p + '-gel', p + '-mila', 840, 90, 4800],
  ] as [number, string, string, string, number, number, number][]) {
    q.push(
      ...appointmentStatements(
        {
          id: p + '-sample' + i,
          salonId: p,
          client,
          phone: '',
          serviceId,
          staffId,
          date: today,
          start,
          end: start + duration,
          status: 'confirmed',
          price,
          source: 'example',
          demo: 1,
        },
        true,
      ),
    );
  }
  q.push(db().prepare('UPDATE salons SET seeded = 1 WHERE id = ?').bind(p));
  await db().batch(q);
}
export async function snapshot(s: Salon): Promise<StudioData> {
  const id = s.id;
  const [
    services,
    staff,
    appointments,
    media,
    drafts,
    campaigns,
    imports,
    audiencePlans,
    opportunities,
    reports,
  ] = await Promise.all([
    rows<StudioData['services'][number]>(
      'SELECT * FROM services WHERE salon_id = ? ORDER BY name',
      id,
    ),
    rows<StudioData['staff'][number]>(
      'SELECT * FROM staff WHERE salon_id = ? ORDER BY name DESC',
      id,
    ),
    rows<Appointment>(
      'SELECT * FROM appointments WHERE salon_id = ? ORDER BY date, start',
      id,
    ),
    rows<StudioData['media'][number]>(
      'SELECT * FROM media WHERE salon_id = ? ORDER BY created_at DESC',
      id,
    ),
    rows<StudioData['drafts'][number]>(
      'SELECT * FROM drafts WHERE salon_id = ? ORDER BY created_at DESC',
      id,
    ),
    rows<StudioData['campaigns'][number]>(
      'SELECT * FROM campaigns WHERE salon_id = ? ORDER BY created_at DESC',
      id,
    ),
    rows<Omit<StudioData['imports'][number], 'rows'> & { rows: string }>(
      'SELECT * FROM imports WHERE salon_id = ? ORDER BY created_at DESC LIMIT 5',
      id,
    ),
    rows<StudioData['audiencePlans'][number]>(
      'SELECT * FROM audience_plans WHERE salon_id=? ORDER BY created_at DESC',
      id,
    ),
    rows<StudioData['opportunities'][number]>(
      'SELECT * FROM opportunities WHERE salon_id=? ORDER BY updated_at DESC',
      id,
    ),
    rows<StudioData['reports'][number]>(
      'SELECT * FROM campaign_reports WHERE salon_id=? ORDER BY updated_at DESC',
      id,
    ),
  ]);
  return {
    salon: s,
    services,
    staff,
    appointments,
    media,
    drafts,
    campaigns,
    audiencePlans,
    opportunities,
    reports,
    imports: imports.map((x) => ({ ...x, rows: JSON.parse(x.rows) })),
    today: localToday(),
    capabilities: {
      advertising: false,
      publishing: false,
      ocr: false,
      ai: false,
    },
  };
}
export function failure(error: unknown) {
  if (error instanceof InputError)
    return Response.json({ error: error.message }, { status: error.status });
  const message = error instanceof Error ? error.message : '';
  if (message.includes('UNIQUE constraint failed: occupancy'))
    return Response.json(
      {
        error: 'Ovaj termin je u međuvremenu zauzet. Odaberite drugo vrijeme.',
      },
      { status: 409 },
    );
  console.error(
    'Studio operation failed',
    message.replace(/\b\d{7,}\b/g, '[redacted]'),
  );
  return Response.json(
    { error: 'Promjena nije spremljena. Pokušajte ponovno.' },
    { status: 500 },
  );
}

export async function boundedJson(
  request: Request,
): Promise<{ action: string; payload: Record<string, unknown> }> {
  if (!request.headers.get('content-type')?.includes('application/json'))
    throw new InputError('Potreban je JSON zahtjev.', 415);
  const reader = request.body?.getReader();
  if (!reader) throw new InputError('Zahtjev je prazan.');
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 700000) {
      await reader.cancel();
      throw new InputError('Zahtjev je prevelik.', 413);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new InputError('Zahtjev nije ispravan.');
  }
  if (
    !body ||
    typeof body !== 'object' ||
    !('action' in body) ||
    typeof body.action !== 'string' ||
    !('payload' in body) ||
    !body.payload ||
    typeof body.payload !== 'object' ||
    Array.isArray(body.payload)
  )
    throw new InputError('Zahtjev nije ispravan.');
  return body as { action: string; payload: Record<string, unknown> };
}
