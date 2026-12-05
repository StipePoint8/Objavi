import { db, rows } from './server';
import {
  InputError,
  textValue,
  integerValue,
  dateValue,
  allowed,
  bookingUrl,
} from './validation';
import type { Salon, Opportunity } from './types';
async function own(table: string, id: string, salonId: string) {
  const row = (
    await rows<Record<string, unknown>>(
      'SELECT * FROM ' + table + ' WHERE id=? AND salon_id=?',
      id,
      salonId,
    )
  )[0];
  if (!row) throw new InputError('Zapis nije pronađen.', 404);
  return row;
}
export async function growthAction(
  action: string,
  p: Record<string, unknown>,
  s: Salon,
) {
  const now = new Date().toISOString();
  if (action === 'saveAudiencePlan') {
    await own('services', textValue(p.serviceId, 'Usluga'), s.id);
    const id = p.id ? textValue(p.id, 'Plan') : crypto.randomUUID();
    if (p.id) await own('audience_plans', id, s.id);
    const values = [
      textValue(p.title, 'Naziv plana', 100),
      textValue(p.area, 'Područje', 150),
      allowed(
        p.approach,
        ['local', 'occasion', 'returning', 'partner'],
        'Pristup',
      ),
      textValue(p.reason, 'Razlog', 1000),
      textValue(p.hypothesis, 'Što provjeravamo', 1000),
      textValue(p.offer, 'Ponuda', 500),
    ];
    if (p.id)
      await db()
        .prepare(
          'UPDATE audience_plans SET service_id=?,title=?,area=?,approach=?,reason=?,hypothesis=?,offer=? WHERE id=? AND salon_id=?',
        )
        .bind(p.serviceId, ...values, id, s.id)
        .run();
    else
      await db()
        .prepare(
          'INSERT INTO audience_plans (id,salon_id,service_id,title,area,approach,reason,hypothesis,offer,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        )
        .bind(id, s.id, p.serviceId, ...values, now)
        .run();
    return { id };
  }
  if (action === 'deleteAudiencePlan') {
    await own('audience_plans', textValue(p.id, 'Plan'), s.id);
    await db()
      .prepare('DELETE FROM audience_plans WHERE id=? AND salon_id=?')
      .bind(p.id, s.id)
      .run();
    return {};
  }
  if (action === 'saveOpportunity') {
    const id = p.id ? textValue(p.id, 'Prilika') : crypto.randomUUID();
    const previous = p.id ? await own('opportunities', id, s.id) : null;
    const name = textValue(p.name, 'Naziv', 120),
      kind = allowed(p.kind, ['partner', 'inbound', 'opt_in'], 'Vrsta prilike');
    const url = bookingUrl(p.sourceUrl || ''),
      evidence = textValue(p.evidence, 'Izvor i datum', 1000),
      reason = textValue(p.reason, 'Razlog', 1000);
    const permission = allowed(
      p.permission,
      ['research', 'invited', 'inbound', 'opt_in'],
      'Osnova kontakta',
    );
    const note = textValue(
      p.permissionNote || '',
      'Bilješka o dopuštenju',
      1000,
      permission === 'research' ? 0 : 8,
    );
    const message = textValue(p.message || '', 'Poruka', 2200, 0),
      status = allowed(
        p.status,
        ['saved', 'contacted', 'replied', 'booked', 'do_not_contact'],
        'Status',
      );
    if (kind === 'partner' && !url)
      throw new InputError('Dodajte javni izvor za poslovnu priliku.');
    if (kind === 'inbound' && permission !== 'inbound')
      throw new InputError('Za osobni upit zabilježite zahtjev klijenta.');
    if (kind === 'opt_in' && permission !== 'opt_in')
      throw new InputError('Za marketing osobi zabilježite njezinu privolu.');
    if (kind === 'partner' && !['research', 'invited'].includes(permission))
      throw new InputError(
        'Za partnera odaberite istraživanje ili poziv na suradnju.',
      );
    if (
      permission === 'research' &&
      !['saved', 'do_not_contact'].includes(status)
    )
      throw new InputError(
        'Prvo zabilježite dopušten način kontakta. Javni profil sam po sebi nije dopuštenje.',
      );
    if (previous?.status === 'do_not_contact' && status !== 'do_not_contact')
      throw new InputError('Kontakt je označen za prestanak komunikacije.');
    const duplicate = (
      await rows<Opportunity>(
        'SELECT * FROM opportunities WHERE salon_id=? AND id!=? AND (lower(name)=lower(?) OR (source_url!=? AND source_url=?))',
        s.id,
        id,
        name,
        '',
        url,
      )
    )[0];
    if (duplicate)
      throw new InputError(
        duplicate.status === 'do_not_contact'
          ? 'Ovaj je kontakt već isključen iz komunikacije.'
          : 'Ova prilika već postoji. Otvorite postojeći zapis.',
        409,
      );
    const values = [
      name,
      kind,
      url,
      evidence,
      reason,
      permission,
      note,
      message,
      status,
      now,
    ];
    if (previous)
      await db()
        .prepare(
          'UPDATE opportunities SET name=?,kind=?,source_url=?,evidence=?,reason=?,permission=?,permission_note=?,message=?,status=?,updated_at=? WHERE id=? AND salon_id=?',
        )
        .bind(...values, id, s.id)
        .run();
    else
      await db()
        .prepare(
          'INSERT INTO opportunities (id,salon_id,name,kind,source_url,evidence,reason,permission,permission_note,message,status,updated_at,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
        )
        .bind(id, s.id, ...values, now)
        .run();
    return { id };
  }
  if (action === 'deleteOpportunity') {
    await own('opportunities', textValue(p.id, 'Prilika'), s.id);
    await db()
      .prepare('DELETE FROM opportunities WHERE id=? AND salon_id=?')
      .bind(p.id, s.id)
      .run();
    return {};
  }
  if (action === 'saveCampaignReport') {
    const campaignId = textValue(p.campaignId, 'Kampanja');
    await own('campaigns', campaignId, s.id);
    const start = dateValue(p.startDate),
      end = dateValue(p.endDate);
    if (end < start) throw new InputError('Provjerite razdoblje izvještaja.');
    const { localToday } = await import('./types');
    if (end > localToday())
      throw new InputError(
        'Izvještaj može sadržavati samo proteklo razdoblje.',
      );
    const keys = [
      'spend',
      'reach',
      'impressions',
      'clicks',
      'inquiries',
      'bookings',
      'attended',
      'value',
    ] as const;
    const m = Object.fromEntries(
      keys.map((k) => [
        k,
        p[k] === null || p[k] === undefined
          ? null
          : integerValue(p[k], k, 0, 100000000),
      ]),
    ) as Record<(typeof keys)[number], number | null>;
    if (m.impressions !== null && m.reach !== null && m.reach > m.impressions)
      throw new InputError('Doseg ne može biti veći od broja prikaza.');
    if (m.bookings !== null && m.attended !== null && m.attended > m.bookings)
      throw new InputError(
        'Dolasci ne mogu biti veći od pripisanih rezervacija.',
      );
    const note = textValue(
      p.sourceNote,
      'Izvor podataka i način pripisivanja',
      1500,
      10,
    );
    await db()
      .prepare(
        'INSERT INTO campaign_reports (id,salon_id,campaign_id,start_date,end_date,spend,reach,impressions,clicks,inquiries,bookings,attended,value,source_note,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET start_date=excluded.start_date,end_date=excluded.end_date,spend=excluded.spend,reach=excluded.reach,impressions=excluded.impressions,clicks=excluded.clicks,inquiries=excluded.inquiries,bookings=excluded.bookings,attended=excluded.attended,value=excluded.value,source_note=excluded.source_note,updated_at=excluded.updated_at WHERE campaign_reports.salon_id=excluded.salon_id',
      )
      .bind(
        crypto.randomUUID(),
        s.id,
        campaignId,
        start,
        end,
        ...keys.map((k) => m[k]),
        note,
        now,
      )
      .run();
    return {};
  }
  throw new InputError('Radnja nije podržana.');
}
