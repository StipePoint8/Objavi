import { growthAction } from '@/lib/growth-server';
import { salonInstant } from '@/lib/timezone';
import {
  db,
  owner,
  salonForOwner,
  snapshot,
  rows,
  appointmentStatements,
  slotStatement,
  sameOrigin,
  failure,
  boundedJson,
} from '@/lib/server';
import {
  InputError,
  textValue,
  integerValue,
  dateValue,
  minuteValue,
  allowed,
  bookingUrl,
  parseCsv,
} from '@/lib/validation';
import {
  money,
  type Salon,
  type Service,
  type Staff,
  type Appointment,
  type Draft,
  type Media,
  type ImportRow,
  type ImportBatch,
} from '@/lib/types';
export const dynamic = 'force-dynamic';
const find = async <T>(table: string, id: string, salonId: string) => {
  const found = (
    await rows<T>(
      'SELECT * FROM ' + table + ' WHERE id = ? AND salon_id = ?',
      id,
      salonId,
    )
  )[0];
  if (!found) throw new InputError('Zapis nije pronađen.', 404);
  return found;
};
async function makeAppointment(
  s: Salon,
  p: Record<string, unknown>,
  source = 'manual',
): Promise<Appointment> {
  const service = await find<Service>(
    'services',
    textValue(p.serviceId, 'Usluga'),
    s.id,
  );
  const staff = await find<Staff>(
    'staff',
    textValue(p.staffId, 'Djelatnik'),
    s.id,
  );
  if (service.category !== staff.category && staff.category !== 'all')
    throw new InputError('Odabrani djelatnik ne izvodi ovu uslugu.');
  const date = dateValue(p.date),
    start = minuteValue(p.start),
    end =
      source === 'import' || source === 'reschedule'
        ? minuteValue(p.end)
        : start + service.duration;
  if (
    end <= start ||
    end - start > 240 ||
    start < s.openMinute ||
    end > s.closeMinute
  )
    throw new InputError(
      'Termin mora biti unutar radnog vremena, do najviše 4 sata.',
    );
  const instant = salonInstant(date, start);
  salonInstant(date, end);
  if (source === 'preview' && instant <= Date.now())
    throw new InputError('Odaberite budući termin.');
  return {
    id: p.id ? textValue(p.id, 'Oznaka termina', 80) : crypto.randomUUID(),
    salonId: s.id,
    client: textValue(p.client, 'Ime klijenta', 100),
    phone: textValue(p.phone ?? '', 'Kontakt', 60, 0),
    serviceId: service.id,
    staffId: staff.id,
    date,
    start,
    end,
    status: 'confirmed',
    price: service.price,
    source,
    demo: source === 'preview' ? 1 : 0,
  };
}
export async function GET() {
  try {
    const s = await salonForOwner(await owner());
    return Response.json(await snapshot(s), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const s = await salonForOwner(await owner());
    if (Number(request.headers.get('content-length') || 0) > 700000)
      throw new InputError('Zahtjev je prevelik.', 413);
    const body = await boundedJson(request);
    const p = body.payload || {};
    let result: unknown = null;
    switch (body.action) {
      case 'saveProfile': {
        const name = textValue(p.name, 'Naziv salona', 100),
          ownerName = textValue(p.ownerName, 'Vaše ime', 60),
          city = textValue(p.city, 'Grad', 80),
          address = textValue(p.address ?? '', 'Adresa', 180, 0),
          phone = textValue(p.phone ?? '', 'Telefon', 60, 0),
          mode = allowed(
            p.bookingMode,
            ['native', 'external'],
            'Način rezervacije',
          ),
          url = bookingUrl(p.bookingUrl ?? ''),
          brand = allowed(p.brand, ['plum', 'forest'], 'Stil');
        const open = minuteValue(p.openTime),
          close = minuteValue(p.closeTime);
        if (close <= open)
          throw new InputError(
            'Završetak radnog vremena mora biti nakon početka.',
          );
        if (mode === 'external' && !url)
          throw new InputError('Dodajte poveznicu postojećeg kalendara.');
        await db()
          .prepare(
            'UPDATE salons SET name=?,owner_name=?,city=?,address=?,phone=?,booking_mode=?,booking_url=?,brand=?,open_minute=?,close_minute=? WHERE id=?',
          )
          .bind(
            name,
            ownerName,
            city,
            address,
            phone,
            mode,
            url,
            brand,
            open,
            close,
            s.id,
          )
          .run();
        break;
      }
      case 'saveStaff': {
        const id = textValue(p.id, 'Djelatnik');
        await find<Staff>('staff', id, s.id);
        await db()
          .prepare(
            'UPDATE staff SET name=?,category=? WHERE id=? AND salon_id=?',
          )
          .bind(
            textValue(p.name, 'Ime djelatnika', 60),
            allowed(p.category, ['nails', 'hair', 'all'], 'Usluge djelatnika'),
            id,
            s.id,
          )
          .run();
        break;
      }
      case 'addStaff': {
        const count = (
          await rows<{ n: number }>(
            'SELECT COUNT(*) AS n FROM staff WHERE salon_id=?',
            s.id,
          )
        )[0].n;
        if (count >= 6)
          throw new InputError('Ova verzija podržava do šest djelatnika.');
        await db()
          .prepare(
            'INSERT INTO staff (id,salon_id,name,category) VALUES (?,?,?,?)',
          )
          .bind(
            crypto.randomUUID(),
            s.id,
            textValue(p.name, 'Ime djelatnika', 60),
            allowed(p.category, ['nails', 'hair', 'all'], 'Usluge djelatnika'),
          )
          .run();
        break;
      }
      case 'addService': {
        const duration = integerValue(p.duration, 'Trajanje', 15, 240);
        if (duration % 15)
          throw new InputError('Trajanje mora biti višekratnik 15 minuta.');
        const count = (
          await rows<{ n: number }>(
            'SELECT COUNT(*) AS n FROM services WHERE salon_id=?',
            s.id,
          )
        )[0].n;
        if (count >= 50) throw new InputError('Dopušteno je do 50 usluga.');
        await db()
          .prepare(
            'INSERT INTO services (id,salon_id,name,price,duration,category) VALUES (?,?,?,?,?,?)',
          )
          .bind(
            crypto.randomUUID(),
            s.id,
            textValue(p.name, 'Naziv usluge', 100),
            integerValue(p.price, 'Cijena', 0, 100000),
            duration,
            allowed(p.category, ['nails', 'hair'], 'Vrsta usluge'),
          )
          .run();
        break;
      }
      case 'saveService': {
        const id = textValue(p.id, 'Usluga');
        await find<Service>('services', id, s.id);
        const price = integerValue(p.price, 'Cijena', 0, 100000),
          duration = integerValue(p.duration, 'Trajanje', 15, 240);
        if (duration % 15)
          throw new InputError('Trajanje mora biti višekratnik 15 minuta.');
        await db().batch([
          db()
            .prepare(
              'UPDATE services SET name=?,price=?,duration=? WHERE id=? AND salon_id=?',
            )
            .bind(
              textValue(p.name, 'Naziv usluge', 100),
              price,
              duration,
              id,
              s.id,
            ),
          db()
            .prepare(
              "UPDATE drafts SET status='draft' WHERE service_id=? AND salon_id=?",
            )
            .bind(id, s.id),
        ]);
        break;
      }
      case 'createAppointment': {
        if (s.bookingMode === 'external')
          throw new InputError(
            'Termine vodite u svom postojećem programu za rezervacije.',
          );
        const a = await makeAppointment(
          s,
          p,
          p.preview === true ? 'preview' : 'manual',
        );
        const existing = (
          await rows<Appointment>(
            'SELECT * FROM appointments WHERE id=? AND salon_id=?',
            a.id,
            s.id,
          )
        )[0];
        if (existing) {
          if (
            existing.client !== a.client ||
            existing.phone !== a.phone ||
            existing.end !== a.end ||
            existing.source !== a.source ||
            existing.date !== a.date ||
            existing.start !== a.start ||
            existing.serviceId !== a.serviceId ||
            existing.staffId !== a.staffId
          )
            throw new InputError('Oznaka termina već je upotrijebljena.', 409);
          result = { id: existing.id };
          break;
        }
        await db().batch(appointmentStatements(a));
        result = { id: a.id };
        break;
      }
      case 'updateAppointment': {
        const previous = await find<Appointment>(
          'appointments',
          textValue(p.id, 'Termin'),
          s.id,
        );
        if (p.status) {
          const status = allowed(
            p.status,
            ['confirmed', 'attended', 'cancelled', 'no_show'],
            'Status',
          );
          const q = [];
          if (status === 'cancelled')
            q.push(
              db()
                .prepare('DELETE FROM occupancy WHERE appointment_id=?')
                .bind(previous.id),
            );
          else if (previous.status === 'cancelled')
            q.push(slotStatement(previous));
          q.push(
            db()
              .prepare(
                'UPDATE appointments SET status=? WHERE id=? AND salon_id=?',
              )
              .bind(status, previous.id, s.id),
          );
          await db().batch(q);
        } else {
          const a = await makeAppointment(
            s,
            {
              ...p,
              client: previous.client,
              phone: previous.phone,
              serviceId: previous.serviceId,
              staffId: p.staffId || previous.staffId,
              end:
                String(
                  Math.floor(
                    (minuteValue(p.start) + previous.end - previous.start) / 60,
                  ),
                ).padStart(2, '0') +
                ':' +
                String(
                  (minuteValue(p.start) + previous.end - previous.start) % 60,
                ).padStart(2, '0'),
            },
            'reschedule',
          );
          await db().batch([
            db()
              .prepare('DELETE FROM occupancy WHERE appointment_id=?')
              .bind(a.id),
            slotStatement(a),
            db()
              .prepare(
                "UPDATE appointments SET date=?,start=?,end=?,staff_id=?,status='confirmed' WHERE id=? AND salon_id=?",
              )
              .bind(a.date, a.start, a.end, a.staffId, a.id, s.id),
          ]);
        }
        break;
      }
      case 'createDraft': {
        const media = await find<Media>(
            'media',
            textValue(p.mediaId, 'Fotografija'),
            s.id,
          ),
          service = await find<Service>(
            'services',
            textValue(p.serviceId, 'Usluga'),
            s.id,
          ),
          layout = allowed(
            p.layout || 'editorial',
            ['editorial', 'minimal', 'bold'],
            'Predložak',
          );
        const id = crypto.randomUUID();
        const title =
          service.category === 'hair'
            ? 'Vrijeme za vaš novi look.'
            : 'Detalji koji se pamte.';
        const caption =
          (media.demo ? 'Ilustrativni primjer. ' : '') +
          service.name +
          ' · ' +
          money(service.price) +
          '\n' +
          s.name +
          ', ' +
          s.city +
          '.\nProvjerite slobodne termine i odaberite vrijeme za sebe.';
        await db()
          .prepare(
            'INSERT INTO drafts (id,salon_id,media_id,service_id,title,caption,layout,status,scheduled_for,demo,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
          )
          .bind(
            id,
            s.id,
            media.id,
            service.id,
            title,
            caption,
            layout,
            'draft',
            '',
            media.demo,
            new Date().toISOString(),
          )
          .run();
        result = { id };
        break;
      }
      case 'saveDraft': {
        await find<Draft>('drafts', textValue(p.id, 'Objava'), s.id);
        const scheduled = textValue(
          p.scheduledFor ?? '',
          'Datum objave',
          20,
          0,
        );
        if (scheduled && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduled))
          throw new InputError('Datum objave nije ispravan.');
        await db()
          .prepare(
            'UPDATE drafts SET title=?,caption=?,layout=?,status=?,scheduled_for=? WHERE id=? AND salon_id=?',
          )
          .bind(
            textValue(p.title, 'Naslov', 100),
            textValue(p.caption, 'Opis objave', 2200),
            allowed(p.layout, ['editorial', 'minimal', 'bold'], 'Predložak'),
            allowed(p.status, ['draft', 'ready'], 'Status'),
            scheduled,
            p.id,
            s.id,
          )
          .run();
        break;
      }
      case 'createCampaign': {
        const service = await find<Service>(
          'services',
          textValue(p.serviceId, 'Usluga'),
          s.id,
        );
        const start = dateValue(p.startDate),
          end = dateValue(p.endDate);
        if (end < start)
          throw new InputError('Završetak kampanje mora biti nakon početka.');
        const budget = integerValue(p.budget, 'Budžet', 5000, 100000);
        await db()
          .prepare(
            'INSERT INTO campaigns (id,salon_id,service_id,name,area,budget,start_date,end_date,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
          )
          .bind(
            crypto.randomUUID(),
            s.id,
            service.id,
            'Novi klijenti · ' + service.name,
            textValue(p.area, 'Područje', 150),
            budget,
            start,
            end,
            'draft',
            new Date().toISOString(),
          )
          .run();
        break;
      }
      case 'archiveCampaign': {
        await find('campaigns', textValue(p.id, 'Kampanja'), s.id);
        await db()
          .prepare(
            "UPDATE campaigns SET status='archived' WHERE id=? AND salon_id=?",
          )
          .bind(p.id, s.id)
          .run();
        break;
      }
      case 'stageImport': {
        const csv = textValue(p.csv, 'CSV', 500000);
        const records = parseCsv(csv);
        const id = crypto.randomUUID();
        await db()
          .prepare(
            'INSERT INTO imports (id,salon_id,rows,status,created_at) VALUES (?,?,?,?,?)',
          )
          .bind(
            id,
            s.id,
            JSON.stringify(records),
            'review',
            new Date().toISOString(),
          )
          .run();
        result = { id };
        break;
      }
      case 'saveImport': {
        const batch = await find<ImportBatch>(
          'imports',
          textValue(p.id, 'Prijenos'),
          s.id,
        );
        if (batch.status !== 'review')
          throw new InputError('Ovaj prijenos je već zaključen.', 409);
        if (!Array.isArray(p.rows) || p.rows.length < 1 || p.rows.length > 200)
          throw new InputError('Dopušteno je 1–200 termina.');
        if (p.rows.some((v) => !v || typeof v !== 'object' || Array.isArray(v)))
          throw new InputError('Redak prijenosa nije ispravan.');
        const records = p.rows.map((v: ImportRow) => ({
          client: textValue(v.client, 'Klijent', 100, 0),
          phone: textValue(v.phone || '', 'Telefon', 60, 0),
          date: textValue(v.date, 'Datum', 10, 0),
          start: textValue(v.start, 'Početak', 5, 0),
          end: textValue(v.end, 'Kraj', 5, 0),
          service: textValue(v.service, 'Usluga', 100, 0),
          staff: textValue(v.staff, 'Djelatnik', 100, 0),
          reviewed: v.reviewed === true,
        }));
        await db()
          .prepare('UPDATE imports SET rows=? WHERE id=? AND salon_id=?')
          .bind(JSON.stringify(records), p.id, s.id)
          .run();
        break;
      }
      case 'commitImport': {
        if (s.bookingMode === 'external')
          throw new InputError(
            'Prije konačnog prijenosa odaberite Objavi kao kalendar.',
          );
        const batch = await find<Omit<ImportBatch, 'rows'> & { rows: string }>(
          'imports',
          textValue(p.id, 'Prijenos'),
          s.id,
        );
        if (batch.status === 'committed') {
          result = { alreadyImported: true };
          break;
        }
        const records = JSON.parse(batch.rows) as ImportRow[];
        if (records.some((r) => !r.reviewed))
          throw new InputError(
            'Pregledajte i potvrdite svaki redak prije prijenosa.',
          );
        const allServices = await rows<Service>(
            'SELECT * FROM services WHERE salon_id=?',
            s.id,
          ),
          allStaff = await rows<Staff>(
            'SELECT * FROM staff WHERE salon_id=?',
            s.id,
          );
        const q = [];
        for (let i = 0; i < records.length; i++) {
          const row = records[i];
          const service = allServices.find(
              (x) => x.name.toLowerCase() === row.service.toLowerCase(),
            ),
            staff = allStaff.find(
              (x) => x.name.toLowerCase() === row.staff.toLowerCase(),
            );
          if (!service || !staff)
            throw new InputError(
              'Redak ' +
                (i + 1) +
                ': usluga ili djelatnik nisu u vašem salonu.',
            );
          const a = await makeAppointment(
            s,
            {
              ...row,
              serviceId: service.id,
              staffId: staff.id,
              id: batch.id + '-' + i,
            },
            'import',
          );
          const duplicate = (
            await rows(
              'SELECT id FROM appointments WHERE salon_id=? AND staff_id=? AND date=? AND start=? AND end=? AND status!=?',
              s.id,
              a.staffId,
              a.date,
              a.start,
              a.end,
              'cancelled',
            )
          )[0];
          if (duplicate)
            throw new InputError(
              'Redak ' +
                (i + 1) +
                ': termin već postoji ili se preklapa. Uredite prijenos.',
              409,
            );
          q.push(...appointmentStatements(a));
        }
        q.push(
          db()
            .prepare(
              "UPDATE imports SET status='committed' WHERE id=? AND salon_id=?",
            )
            .bind(batch.id, s.id),
        );
        await db().batch(q);
        result = { count: records.length };
        break;
      }
      case 'clearExamples': {
        await db().batch([
          db()
            .prepare(
              'DELETE FROM occupancy WHERE appointment_id IN (SELECT id FROM appointments WHERE salon_id=? AND demo=1)',
            )
            .bind(s.id),
          db()
            .prepare('DELETE FROM appointments WHERE salon_id=? AND demo=1')
            .bind(s.id),
          db()
            .prepare('DELETE FROM drafts WHERE salon_id=? AND demo=1')
            .bind(s.id),
          db()
            .prepare('DELETE FROM media WHERE salon_id=? AND demo=1')
            .bind(s.id),
          db().prepare('UPDATE salons SET demo=0 WHERE id=?').bind(s.id),
        ]);
        break;
      }
      default:
        result = await growthAction(body.action, p, s);
    }
    const fresh = await salonForOwner(await owner());
    return Response.json(
      { data: await snapshot(fresh), result },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (e) {
    return failure(e);
  }
}
