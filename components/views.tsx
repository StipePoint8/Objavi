'use client';
/* oxlint-disable next/no-img-element -- Original private R2 media is authenticated; avoid public image proxying. */
import { useState, type SubmitEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Link2,
  MapPin,
  Megaphone,
  Plus,
  ShieldCheck,
  Upload,
  Wallet,
  LoaderCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { Field, Choice, Blank, ErrorNote } from './fields';
import {
  type StudioData,
  type Appointment,
  type Draft,
  type Media,
  money,
  time,
  mediaUrl,
} from '@/lib/types';
import { type Act, download, csvCell } from '@/lib/client';
const dateLabel = (d: string, short = false) =>
  new Intl.DateTimeFormat('hr-HR', {
    weekday: short ? 'short' : 'long',
    day: 'numeric',
    month: short ? 'short' : 'long',
  }).format(new Date(d + 'T12:00:00'));
const shift = (d: string, n: number) =>
  new Date(new Date(d + 'T12:00:00Z').getTime() + n * 86400000)
    .toISOString()
    .slice(0, 10);
const statusLabel: Record<string, string> = {
  confirmed: 'Potvrđeno',
  attended: 'Ostvaren dolazak',
  cancelled: 'Otkazano',
  no_show: 'Nedolazak',
};
export function CalendarView({
  data,
  onNew,
  onEdit,
  onImport,
}: {
  data: StudioData;
  onNew: (date: string) => void;
  onEdit: (a: Appointment) => void;
  onImport: () => void;
}) {
  const [date, setDate] = useState(data.today),
    [staff, setStaff] = useState('all');
  const selected = new Date(date + 'T12:00:00Z');
  const monday = shift(date, -((selected.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => shift(monday, i));
  const filtered = data.appointments.filter(
    (a) => a.date === date && (staff === 'all' || a.staffId === staff),
  );
  function exportCsv() {
    const csv = [
      [
        'datum',
        'pocetak',
        'kraj',
        'klijent',
        'telefon',
        'usluga',
        'djelatnik',
        'status',
      ],
      ...data.appointments.map((a) => [
        a.date,
        time(a.start),
        time(a.end),
        a.client,
        a.phone,
        data.services.find((s) => s.id === a.serviceId)?.name,
        data.staff.find((s) => s.id === a.staffId)?.name,
        statusLabel[a.status],
      ]),
    ]
      .map((row) => row.map(csvCell).join(','))
      .join('\n');
    download(
      new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
      'objavi-termini.csv',
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SVAKI TERMIN NA SVOM MJESTU</p>
          <h1>Vaš raspored.</h1>
          <p>Manje prepisivanja. Više vremena za klijente.</p>
        </div>
        <Button
          className="primary-button"
          onClick={() => onNew(date)}
          aria-label="Novi termin"
        >
          <Plus /> Novi termin
        </Button>
      </div>
      <div className="calendar-toolbar">
        <div className="row-actions">
          <Button
            variant="outline"
            size="icon"
            aria-label="Prethodni tjedan"
            onClick={() => setDate(shift(date, -7))}
          >
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={() => setDate(data.today)}>
            Danas
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Sljedeći tjedan"
            onClick={() => setDate(shift(date, 7))}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="row-actions">
          <button className="text-link" onClick={onImport}>
            <FileSpreadsheet size={17} /> Prenesi termine
          </button>
          <button
            className="icon-action"
            aria-label="Izvezi sve termine u CSV"
            onClick={exportCsv}
          >
            <Download size={18} />
          </button>
        </div>
      </div>
      <div className="week-strip">
        {days.map((d) => (
          <button
            key={d}
            className={d === date ? 'selected' : ''}
            onClick={() => setDate(d)}
            aria-pressed={d === date}
          >
            <span>
              {new Intl.DateTimeFormat('hr-HR', { weekday: 'short' }).format(
                new Date(d + 'T12:00:00'),
              )}
            </span>
            <strong>{Number(d.slice(-2))}</strong>
            {d === data.today && <i aria-label="danas" />}
          </button>
        ))}
      </div>
      <div className="calendar-day-heading">
        <div>
          <h2>{dateLabel(date)}</h2>
          <p>
            {filtered.filter((a) => a.status !== 'cancelled').length} termina ·{' '}
            {time(data.salon.openMinute)}–{time(data.salon.closeMinute)}
          </p>
        </div>
        <Choice
          label="Filtriraj djelatnika"
          value={staff}
          onChange={setStaff}
          options={[
            { value: 'all', label: 'Cijeli tim' },
            ...data.staff.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
      </div>
      <div className="agenda-grid">
        {data.staff
          .filter((s) => staff === 'all' || s.id === staff)
          .map((person) => (
            <section className="agenda-column" key={person.id}>
              <div className="staff-heading">
                <span className={'staff-initial ' + person.category}>
                  {person.name[0]}
                </span>
                <div>
                  <h3>{person.name}</h3>
                  <small>
                    {person.category === 'nails'
                      ? 'Nokti'
                      : person.category === 'hair'
                        ? 'Kosa'
                        : 'Sve usluge'}
                  </small>
                </div>
              </div>
              {filtered.filter((a) => a.staffId === person.id).length ? (
                filtered
                  .filter((a) => a.staffId === person.id)
                  .map((a) => (
                    <button
                      className={
                        'agenda-appointment ' + a.status + ' ' + person.category
                      }
                      key={a.id}
                      onClick={() => onEdit(a)}
                    >
                      <div>
                        <span>
                          {time(a.start)}–{time(a.end)}
                        </span>
                        <small>
                          {a.demo ? 'Primjer' : statusLabel[a.status]}
                        </small>
                      </div>
                      <h3>{a.client}</h3>
                      <p>
                        {data.services.find((s) => s.id === a.serviceId)?.name}
                      </p>
                      <footer>
                        {money(a.price)}
                        <ChevronRight size={16} />
                      </footer>
                    </button>
                  ))
              ) : (
                <div className="agenda-empty">
                  <span>Dan ima prostora.</span>
                  <p>Ovdje će se pojaviti rezervirani termini.</p>
                </div>
              )}
              <button className="agenda-add" onClick={() => onNew(date)}>
                <Plus size={16} /> Dodaj termin
              </button>
            </section>
          ))}
      </div>
      {!!data.salon.demo && (
        <p className="bottom-note">
          Primjeri su označeni i ne ulaze u stvarne rezultate.
        </p>
      )}
    </>
  );
}
export function ContentView({
  data,
  onUpload,
  onDraft,
  onMedia,
}: {
  data: StudioData;
  onUpload: () => void;
  onDraft: (d: Draft) => void;
  onMedia: (m: Media) => void;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">VAŠ RAD, LIJEPO ISPRIČAN</p>
          <h1>
            Sadržaj s <em>potpisom.</em>
          </h1>
          <p>Vaše fotografije, vaša estetika, vaš ritam.</p>
        </div>
        <Button
          className="primary-button"
          onClick={onUpload}
          aria-label="Dodaj svoj rad"
        >
          <Upload /> Dodaj svoj rad
        </Button>
      </div>
      <Tabs defaultValue="drafts" className="content-tabs">
        <TabsList className="studio-tabs">
          <TabsTrigger value="drafts">
            Objave <span>{data.drafts.length}</span>
          </TabsTrigger>
          <TabsTrigger value="media">
            Moja galerija <span>{data.media.length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="drafts">
          {data.drafts.length ? (
            <div className="content-grid">
              {data.drafts.map((d) => {
                const m = data.media.find((m) => m.id === d.mediaId);
                if (!m) return null;
                return (
                  <button
                    key={d.id}
                    className="content-tile"
                    onClick={() => onDraft(d)}
                  >
                    <div className="content-image">
                      {m.mime.startsWith('video/') ? (
                        <video
                          src={mediaUrl(m)}
                          muted
                          playsInline
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={mediaUrl(m)}
                          alt={m.demo ? 'Ilustrativni primjer' : m.name}
                        />
                      )}
                      <span className="image-badge">
                        {d.demo
                          ? 'Primjer'
                          : d.status === 'ready'
                            ? 'Spremno'
                            : 'Nacrt'}
                      </span>
                      <span className="tile-arrow">
                        <ArrowUpRight size={19} />
                      </span>
                    </div>
                    <div className="content-tile-copy">
                      <h3>{d.title}</h3>
                      <p>
                        {d.scheduledFor
                          ? new Date(d.scheduledFor).toLocaleString('hr-HR')
                          : 'Uredite i odaberite svoj trenutak'}
                      </p>
                      <span>Instagram · Facebook</span>
                    </div>
                  </button>
                );
              })}
              <button className="new-content-tile" onClick={onUpload}>
                <span>
                  <Plus size={28} />
                </span>
                <h3>Vaša sljedeća dobra objava.</h3>
                <p>Počnite fotografijom svog rada.</p>
              </button>
            </div>
          ) : (
            <Blank
              title="Ovdje počinje vaša priča."
              description="Dodajte fotografiju, zatim je u galeriji pretvorite u objavu."
            >
              <Button className="primary-button" onClick={onUpload}>
                <Upload />
                Dodaj rad
              </Button>
            </Blank>
          )}
        </TabsContent>
        <TabsContent value="media">
          {data.media.length ? (
            <div className="media-grid">
              {data.media.map((m) => (
                <button
                  className="media-tile"
                  key={m.id}
                  onClick={() => onMedia(m)}
                >
                  {m.mime.startsWith('video/') ? (
                    <video
                      src={mediaUrl(m)}
                      muted
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <img src={mediaUrl(m)} alt={m.name} />
                  )}
                  <div>
                    <strong>{m.name}</strong>
                    <span>
                      {m.demo
                        ? 'Ilustrativni primjer'
                        : 'Privatno · ' +
                          (m.size / 1024 / 1024).toFixed(1) +
                          ' MB'}
                      <ArrowUpRight size={16} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <Blank
              title="Galerija čeka vaš rad."
              description="Originali ostaju privatni dok sami ne odlučite objaviti sadržaj."
            >
              <Button className="primary-button" onClick={onUpload}>
                Dodaj fotografije
              </Button>
            </Blank>
          )}
        </TabsContent>
      </Tabs>
      <div className="channel-footnote">
        <span>Instagram</span>
        <span>Facebook</span>
        <span>TikTok</span>
        <span>YouTube</span>
        <p>
          Preuzmite slike i kratke videozapise. Izravno objavljivanje još nije
          povezano.
        </p>
      </div>
    </>
  );
}
export function MarketingView({
  data,
  onNew,
  act,
  onBooking,
}: {
  data: StudioData;
  onNew: () => void;
  act: Act;
  onBooking: () => void;
}) {
  const [selected, setSelected] = useState(''),
    [error, setError] = useState('');
  const campaigns = data.campaigns.filter((c) => c.status !== 'archived');
  const current = campaigns.find((c) => c.id === selected) || campaigns[0];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DOBAR RAD ZASLUŽUJE DOBRU PUBLIKU</p>
          <h1>
            Blizu vaših
            <br className="mobile-only" /> <em>novih klijenata.</em>
          </h1>
          <p>Lokalni marketing, s jasnim planom i budžetom.</p>
        </div>
        <Button
          className="primary-button"
          onClick={onNew}
          aria-label="Nova kampanja"
        >
          <Plus /> Nova kampanja
        </Button>
      </div>
      <div className="marketing-status">
        <span className="connection-dot" />
        <p>
          Oglasni računi nisu povezani. Kampanje se spremaju kao nacrti, bez
          trošenja novca.
        </p>
      </div>
      {!current ? (
        <div className="campaign-intro">
          <div>
            <span className="soft-icon">
              <Megaphone size={25} />
            </span>
            <h2>
              Jedna usluga.
              <br />
              Prava lokalna publika.
            </h2>
            <p>
              Odaberite uslugu, područje i budžet. Zajedno čine jasan plan za
              vaš sljedeći korak.
            </p>
            <Button className="primary-button" onClick={onNew}>
              Pripremi prvu kampanju <ArrowRight />
            </Button>
          </div>
          <div className="campaign-example">
            <div className="campaign-example-top">
              <span>VAŠ PLAN KAMPANJE</span>
              <Megaphone size={18} />
            </div>
            <div>
              <span>01</span>
              <p>
                Što ističemo?<strong>Vašu uslugu i stvarni rad</strong>
              </p>
            </div>
            <div>
              <span>02</span>
              <p>
                Kome se obraćamo?<strong>Ljudima u vašoj blizini</strong>
              </p>
            </div>
            <div>
              <span>03</span>
              <p>
                Što slijedi nakon klika?<strong>Jednostavna rezervacija</strong>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="campaign-workspace">
          <div className="campaign-list">
            {campaigns.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                className={current.id === c.id ? 'selected' : ''}
              >
                <span className="subtle-pill">Nacrt</span>
                <h3>{c.name}</h3>
                <p>{c.area}</p>
                <strong>{money(c.budget)}</strong>
                <small>Budžet za oglase</small>
              </button>
            ))}
          </div>
          <section className="campaign-detail">
            <div className="section-top">
              <div>
                <span className="eyebrow">PLAN KAMPANJE</span>
                <h2>{current.name}</h2>
              </div>
              <span className="subtle-pill">Nije pokrenuto</span>
            </div>
            <div className="channel-row">
              <span>Instagram</span>
              <span>Facebook</span>
            </div>
            <dl className="detail-facts">
              <div>
                <dt>Područje</dt>
                <dd>{current.area}</dd>
              </div>
              <div>
                <dt>Usluga</dt>
                <dd>
                  {data.services.find((s) => s.id === current.serviceId)?.name}
                </dd>
              </div>
              <div>
                <dt>Razdoblje</dt>
                <dd>
                  {dateLabel(current.startDate, true)} –{' '}
                  {dateLabel(current.endDate, true)}
                </dd>
              </div>
              <div>
                <dt>Ukupno za oglase</dt>
                <dd>{money(current.budget)}</dd>
              </div>
              <div>
                <dt>Growth usluga / mjesec</dt>
                <dd>249 €</dd>
              </div>
            </dl>
            <p className="form-hint">
              Budžet za oglase je zaseban trošak salona. Spremanje plana ništa
              ne naplaćuje.
            </p>
            <div className="notice">
              <ShieldCheck size={20} />
              <p>
                Prije pokretanja potrebno je povezati oglasni račun i potvrditi
                sadržaj, publiku i budžet.
              </p>
            </div>
            <div className="row-actions">
              <Button variant="outline" onClick={onBooking}>
                <Link2 /> Pregled rezervacije
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  try {
                    await act('archiveCampaign', { id: current.id });
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Arhiviraj nacrt
              </Button>
            </div>
          </section>
        </div>
      )}
      <ErrorNote error={error} />
      <div className="marketing-principles">
        <div>
          <MapPin />
          <h3>Lokalno i relevantno</h3>
          <p>Područje koje vašim klijentima ima smisla.</p>
        </div>
        <div>
          <Wallet />
          <h3>Vi određujete granice</h3>
          <p>Jasan budžet prije bilo kakvog trošenja.</p>
        </div>
        <div>
          <CalendarDays />
          <h3>Put do rezervacije</h3>
          <p>Usluga, cijena i dostupni termini na jednom mjestu.</p>
        </div>
      </div>
    </>
  );
}
export function ResultsView({
  data,
  onMarketing,
}: {
  data: StudioData;
  onMarketing: () => void;
}) {
  const [period, setPeriod] = useState('month');
  const start =
    period === 'week' ? shift(data.today, -6) : data.today.slice(0, 8) + '01';
  const real = data.appointments.filter(
    (a) => !a.demo && a.date >= start && a.date <= data.today,
  );
  const attended = real.filter((a) => a.status === 'attended'),
    active = real.filter((a) => a.status !== 'cancelled');
  const upcoming = data.appointments.filter(
    (a) => !a.demo && a.date > data.today && a.status === 'confirmed',
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">JASNI PODACI, MIRNIJE ODLUKE</p>
          <h1>
            Kako vaš salon <em>raste.</em>
          </h1>
          <p>Stvarni termini i dolasci. Bez uljepšavanja brojki.</p>
        </div>
        <Choice
          label="Razdoblje rezultata"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'month', label: 'Ovaj mjesec' },
            { value: 'week', label: 'Zadnjih 7 dana' },
          ]}
        />
      </div>
      <div className="metrics-grid">
        <div className="metric-card">
          <CalendarDays />
          <span>Rezervirani termini</span>
          <strong>{active.length}</strong>
          <small>U odabranom razdoblju</small>
        </div>
        <div className="metric-card">
          <Check />
          <span>Ostvareni dolasci</span>
          <strong>{attended.length}</strong>
          <small>Ručno potvrđeni u kalendaru</small>
        </div>
        <div className="metric-card">
          <Wallet />
          <span>Vrijednost ostvarenih usluga</span>
          <strong>
            {money(attended.reduce((sum, a) => sum + a.price, 0))}
          </strong>
          <small>Prema cjeniku · nije potvrda naplate</small>
        </div>
      </div>
      <div className="results-grid">
        <section className="panel">
          <div className="section-top">
            <h2>Iza svakog broja je termin.</h2>
            <CalendarDays size={21} />
          </div>
          {real.length ? (
            <div className="outcome-list">
              {[
                [
                  'Potvrđeni, bez evidentiranog ishoda',
                  real.filter((a) => a.status === 'confirmed').length,
                ],
                ['Klijent je došao', attended.length],
                [
                  'Klijent nije došao',
                  real.filter((a) => a.status === 'no_show').length,
                ],
                [
                  'Otkazano',
                  real.filter((a) => a.status === 'cancelled').length,
                ],
                ['Budući potvrđeni termini', upcoming.length],
              ].map(([label, n]) => (
                <div key={String(label)}>
                  <span>{label}</span>
                  <strong>{n}</strong>
                </div>
              ))}
            </div>
          ) : (
            <Blank
              title="Prvi stvarni podaci tek dolaze."
              description="Dodajte termin i označite ishod dolaska. Primjeri salona nisu uključeni u rezultate."
            />
          )}
        </section>
        <section className="panel ad-results">
          <span className="soft-icon">
            <Megaphone />
          </span>
          <h2>Rezultati oglašavanja</h2>
          <p>
            Oglasni računi još nisu povezani. Ručne izvještaje s izvorom
            podataka možete voditi ispod. Automatski podaci prikazat će se nakon
            povezivanja.
          </p>
          <div className="unavailable-metrics">
            <div>
              <span>Doseg</span>
              <strong>—</strong>
            </div>
            <div>
              <span>Potrošnja</span>
              <strong>—</strong>
            </div>
          </div>
          <button className="text-link" onClick={onMarketing}>
            Pregled marketinga <ArrowRight size={17} />
          </button>
        </section>
      </div>
    </>
  );
}
export function SettingsView({
  data,
  act,
  notify,
}: {
  data: StudioData;
  act: Act;
  notify: (s: string) => void;
}) {
  const s = data.salon;
  const [form, setForm] = useState({
      name: s.name,
      ownerName: s.ownerName,
      city: s.city,
      address: s.address,
      phone: s.phone,
      bookingMode: s.bookingMode,
      bookingUrl: s.bookingUrl,
      brand: s.brand,
      openTime: time(s.openMinute),
      closeTime: time(s.closeMinute),
    }),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [clear, setClear] = useState(false),
    [editService, setEditService] = useState(
      data.services.map((s) => ({ ...s })),
    ),
    [editStaff, setEditStaff] = useState(data.staff.map((s) => ({ ...s })));
  const change = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));
  async function save(e: SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await act('saveProfile', form);
      notify('Podaci salona su spremljeni.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DA SVE ZVUČI I IZGLEDA KAO VI</p>
          <h1>
            Vaš salon.
            <br />
            <em>Vaš potpis.</em>
          </h1>
          <p>Podaci koje pamtimo za svaku sljedeću objavu.</p>
        </div>
      </div>
      <Tabs defaultValue="profile">
        <TabsList className="studio-tabs">
          <TabsTrigger value="profile">Profil salona</TabsTrigger>
          <TabsTrigger value="services">Usluge i tim</TabsTrigger>
          <TabsTrigger value="access">Računi i podaci</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <form className="settings-panel flow-form" onSubmit={save}>
            <div className="form-grid">
              <Field label="Naziv salona">
                <Input
                  value={form.name}
                  onChange={(e) => change('name', e.target.value)}
                  required
                />
              </Field>
              <Field label="Vaše ime">
                <Input
                  value={form.ownerName}
                  onChange={(e) => change('ownerName', e.target.value)}
                  required
                />
              </Field>
              <Field label="Grad">
                <Input
                  value={form.city}
                  onChange={(e) => change('city', e.target.value)}
                  required
                />
              </Field>
              <Field label="Adresa">
                <Input
                  value={form.address}
                  onChange={(e) => change('address', e.target.value)}
                />
              </Field>
              <Field label="Telefon">
                <Input
                  value={form.phone}
                  onChange={(e) => change('phone', e.target.value)}
                />
              </Field>
              <Field label="Stil salona">
                <Choice
                  label="Stil salona"
                  value={form.brand}
                  onChange={(v) => change('brand', v)}
                  options={[
                    { value: 'plum', label: 'Topla šljiva' },
                    { value: 'forest', label: 'Mirna zelena' },
                  ]}
                />
              </Field>
            </div>
            <h3>Rezervacije</h3>
            <Field label="Gdje vodite kalendar?">
              <Choice
                label="Način rezervacija"
                value={form.bookingMode}
                onChange={(v) => change('bookingMode', v)}
                options={[
                  { value: 'native', label: 'Objavi kalendar' },
                  { value: 'external', label: 'Moj postojeći program' },
                ]}
              />
            </Field>
            {form.bookingMode === 'external' && (
              <Field
                label="Poveznica za rezervacije"
                hint="Zadržavate svoj postojeći kalendar; ne predstavljamo ga kao sinkroniziran."
              >
                <Input
                  type="url"
                  value={form.bookingUrl}
                  onChange={(e) => change('bookingUrl', e.target.value)}
                  placeholder="https://"
                  required
                />
              </Field>
            )}
            <div className="form-grid">
              <Field label="Početak radnog vremena">
                <Input
                  type="time"
                  step="900"
                  value={form.openTime}
                  onChange={(e) => change('openTime', e.target.value)}
                  required
                />
              </Field>
              <Field label="Kraj radnog vremena">
                <Input
                  type="time"
                  step="900"
                  value={form.closeTime}
                  onChange={(e) => change('closeTime', e.target.value)}
                  required
                />
              </Field>
            </div>
            <p className="form-hint">
              Prvi kalendar koristi isti dnevni raspon. Posebni rasporedi,
              odmori i zatvoreni dani još nisu podržani.
            </p>
            <ErrorNote error={error} />
            <div>
              <Button type="submit" className="primary-button" disabled={busy}>
                {busy ? <LoaderCircle className="spin" /> : <Check />}Spremi
                profil
              </Button>
            </div>
          </form>
        </TabsContent>
        <TabsContent value="services">
          <div className="settings-panel">
            <h2>Vaš cjenik</h2>
            <p className="form-hint">
              Promjene vrijede za nove termine. Postojeći zadržavaju spremljenu
              cijenu.
            </p>
            <div className="service-edit-list">
              {editService.map((service, i) => (
                <form
                  key={service.id}
                  className="service-edit"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    setError('');
                    try {
                      const saved = await act(
                        service.id.startsWith('new-')
                          ? 'addService'
                          : 'saveService',
                        { ...service },
                      );
                      setEditService(saved.data.services);
                      notify(
                        'Usluga je spremljena. Pregledajte postojeće tekstove objava.',
                      );
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Field label="Usluga">
                    <Input
                      value={service.name}
                      onChange={(e) =>
                        setEditService((prev) =>
                          prev.map((s, n) =>
                            n === i ? { ...s, name: e.target.value } : s,
                          ),
                        )
                      }
                      required
                    />
                  </Field>
                  <div className="form-grid">
                    <Field label="Cijena (€)">
                      <Input
                        type="number"
                        min="0"
                        step=".01"
                        value={service.price / 100}
                        onChange={(e) =>
                          setEditService((prev) =>
                            prev.map((s, n) =>
                              n === i
                                ? {
                                    ...s,
                                    price: Math.round(
                                      Number(e.target.value) * 100,
                                    ),
                                  }
                                : s,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field label="Trajanje (min)">
                      <Input
                        type="number"
                        min="15"
                        max="240"
                        step="15"
                        value={service.duration}
                        onChange={(e) =>
                          setEditService((prev) =>
                            prev.map((s, n) =>
                              n === i
                                ? { ...s, duration: Number(e.target.value) }
                                : s,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                  <div className="service-kind">
                    {service.id.startsWith('new-') ? (
                      <Choice
                        label="Vrsta usluge"
                        value={service.category}
                        onChange={(v) =>
                          setEditService((prev) =>
                            prev.map((s, n) =>
                              n === i ? { ...s, category: v } : s,
                            ),
                          )
                        }
                        options={[
                          { value: 'nails', label: 'Nokti' },
                          { value: 'hair', label: 'Kosa' },
                        ]}
                      />
                    ) : (
                      <span className="subtle-pill">
                        {service.category === 'nails' ? 'Nokti' : 'Kosa'}
                      </span>
                    )}
                    <Button type="submit" variant="outline" disabled={busy}>
                      Spremi uslugu
                    </Button>
                  </div>
                </form>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-5"
              disabled={editService.some((s) => s.id.startsWith('new-'))}
              onClick={() =>
                setEditService((prev) => [
                  ...prev,
                  {
                    id: 'new-' + crypto.randomUUID(),
                    salonId: data.salon.id,
                    name: '',
                    price: 3500,
                    duration: 60,
                    category: 'nails',
                  },
                ])
              }
            >
              <Plus /> Dodaj uslugu
            </Button>
            <h2 className="team-title">Vaš tim</h2>
            <div className="staff-edit-list">
              {editStaff.map((person, i) => (
                <form
                  className="staff-edit"
                  key={person.id}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    setError('');
                    try {
                      const saved = await act(
                        person.id.startsWith('new-') ? 'addStaff' : 'saveStaff',
                        person,
                      );
                      setEditStaff(saved.data.staff);
                      notify('Djelatnik je spremljen.');
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Field label="Ime">
                    <Input
                      value={person.name}
                      onChange={(e) =>
                        setEditStaff((prev) =>
                          prev.map((p, n) =>
                            n === i ? { ...p, name: e.target.value } : p,
                          ),
                        )
                      }
                      required
                      maxLength={60}
                    />
                  </Field>
                  <Field label="Izvodi usluge">
                    <Choice
                      label="Usluge djelatnika"
                      value={person.category}
                      onChange={(v) =>
                        setEditStaff((prev) =>
                          prev.map((p, n) =>
                            n === i ? { ...p, category: v } : p,
                          ),
                        )
                      }
                      options={[
                        { value: 'nails', label: 'Nokti' },
                        { value: 'hair', label: 'Kosa' },
                        { value: 'all', label: 'Sve usluge' },
                      ]}
                    />
                  </Field>
                  <Button type="submit" variant="outline" disabled={busy}>
                    Spremi
                  </Button>
                </form>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-5"
              disabled={
                editStaff.length >= 6 ||
                editStaff.some((s) => s.id.startsWith('new-'))
              }
              onClick={() =>
                setEditStaff((prev) => [
                  ...prev,
                  {
                    id: 'new-' + crypto.randomUUID(),
                    salonId: data.salon.id,
                    name: '',
                    category: 'nails',
                  },
                ])
              }
            >
              <Plus /> Dodaj djelatnika
            </Button>
            <ErrorNote error={error} />
          </div>
        </TabsContent>
        <TabsContent value="access">
          <div className="settings-panel">
            <h2>Vaši računi ostaju vaši.</h2>
            <div className="connection-list">
              {['Instagram i Facebook', 'TikTok', 'YouTube'].map((name) => (
                <div key={name}>
                  <span>{name}</span>
                  <small>Nije povezano</small>
                </div>
              ))}
            </div>
            <p className="form-hint">
              U ovoj verziji možete preuzeti sadržaj i pripremiti kampanju.
              Objavljivanje, oglasi, naplata i OCR nisu aktivirani.
            </p>
            <h3 className="team-title">Privatni pristup</h3>
            <p className="form-hint">
              Ova verzija dostupna je vlasniku putem prijave. Stranica za
              rezervacije zasad je privatni pretpregled.
            </p>
            {!!s.demo && (
              <>
                <h3 className="team-title">Krenite sa svojim podacima</h3>
                <p className="form-hint">
                  Uklonite ilustrativne objave i ogledne termine. Vaše dodane
                  datoteke i stvarni termini ostaju.
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setClear(true)}
                >
                  Ukloni primjere
                </Button>
              </>
            )}
            <p className="form-hint mt-6">
              Izvoz svih termina dostupan je u kalendaru. Fotografije i
              videozapise možete preuzeti iz uređivača.
            </p>
          </div>
        </TabsContent>
      </Tabs>
      <AlertDialog open={clear} onOpenChange={setClear}>
        <AlertDialogContent>
          <AlertDialogTitle>Ukloniti ogledne podatke?</AlertDialogTitle>
          <AlertDialogDescription>
            Obrisat ćemo samo označene primjere objava, fotografija i termina.
            Vaš vlastiti sadržaj ostaje.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Odustani</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await act('clearExamples', {});
                  setClear(false);
                  notify('Primjeri su uklonjeni.');
                } catch (e) {
                  setError((e as Error).message);
                  setClear(false);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Ukloni primjere
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
export function BookingView({
  data,
  act,
  onBack,
}: {
  data: StudioData;
  act: Act;
  onBack: () => void;
}) {
  const [service, setService] = useState(data.services[0].id),
    [staff, setStaff] = useState(''),
    [date, setDate] = useState(data.today),
    [slot, setSlot] = useState<number | null>(null),
    [client, setClient] = useState(''),
    [phone, setPhone] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [confirmed, setConfirmed] = useState<Appointment | null>(null),
    [requestId] = useState(() => crypto.randomUUID());
  const selected = data.services.find((s) => s.id === service)!;
  const eligible = data.staff.filter(
    (s) => s.category === selected.category || s.category === 'all',
  );
  const chosen = eligible.find((s) => s.id === staff) || eligible[0];
  const slots = Array.from(
    {
      length: Math.max(
        0,
        Math.floor(
          (data.salon.closeMinute - data.salon.openMinute - selected.duration) /
            15,
        ) + 1,
      ),
    },
    (_, i) => data.salon.openMinute + i * 15,
  ).filter(
    (start) =>
      (date !== data.today ||
        start >
          Number(
            new Intl.DateTimeFormat('en-GB', {
              timeZone: 'Europe/Zagreb',
              hour: '2-digit',
              hourCycle: 'h23',
            }).format(new Date()),
          ) *
            60 +
            Number(
              new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Europe/Zagreb',
                minute: '2-digit',
              }).format(new Date()),
            )) &&
      !data.appointments.some(
        (a) =>
          a.date === date &&
          a.staffId === chosen?.id &&
          a.status !== 'cancelled' &&
          start < a.end &&
          start + selected.duration > a.start,
      ),
  );
  return (
    <div className="booking-surface">
      <div className="booking-top">
        <button className="text-link" onClick={onBack}>
          <ArrowLeft size={16} /> Natrag u salon
        </button>
        <span className="preview-pill">Privatni pretpregled</span>
      </div>
      <div className="booking-header">
        <span className="booking-monogram">
          {data.salon.name[0].toLowerCase()}
        </span>
        <p className="eyebrow">{data.salon.city}</p>
        <h1>{data.salon.name}</h1>
        <p>Mali trenutak, samo za vas.</p>
      </div>
      <div className="booking-card">
        {confirmed ? (
          <div className="booking-confirmed">
            <span className="success-circle">
              <Check size={30} />
            </span>
            <h2>Termin je spremljen.</h2>
            <p>{selected.name}</p>
            <strong>
              {dateLabel(confirmed.date)} · {time(confirmed.start)}
            </strong>
            <p>
              {chosen?.name} · {money(confirmed.price)}
            </p>
            <div className="notice">
              Ovo je privatni test. Poruke i potvrde klijentima nisu slane.
            </div>
            <Button className="primary-button" onClick={onBack}>
              Pogledaj kalendar
            </Button>
          </div>
        ) : data.salon.bookingMode === 'external' ? (
          <>
            <h2>Rezervirajte u našem kalendaru.</h2>
            <p className="form-hint">
              Dostupnost i potvrdu vodi postojeći program salona.
            </p>
            <a
              href={data.salon.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="external-booking-link"
            >
              Otvori rezervacije <ArrowUpRight size={18} />
            </a>
          </>
        ) : (
          <form
            className="flow-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (slot === null) return;
              setError('');
              setBusy(true);
              try {
                const result = await act('createAppointment', {
                  id: requestId,
                  preview: true,
                  serviceId: service,
                  staffId: chosen.id,
                  date,
                  start: time(slot),
                  client,
                  phone,
                });
                setConfirmed(
                  result.data.appointments.find(
                    (a) => a.id === result.result?.id,
                  )!,
                );
              } catch (e) {
                setError((e as Error).message);
                setSlot(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            <span className="step-label">01 · VAŠ TRETMAN</span>
            <div className="booking-services">
              {data.services.map((s) => (
                <button
                  type="button"
                  className={s.id === service ? 'selected' : ''}
                  key={s.id}
                  onClick={() => {
                    setService(s.id);
                    setSlot(null);
                  }}
                >
                  <span>
                    <strong>{s.name}</strong>
                    <small>{s.duration} min</small>
                  </span>
                  <b>{money(s.price)}</b>
                  {s.id === service && <Check size={17} />}
                </button>
              ))}
            </div>
            <span className="step-label">02 · VAŠ TRENUTAK</span>
            <div className="form-grid">
              <Field label="Datum">
                <Input
                  type="date"
                  value={date}
                  min={data.today}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setSlot(null);
                  }}
                  required
                />
              </Field>
              <Field label="Djelatnik">
                <Choice
                  label="Odabir djelatnika"
                  value={chosen?.id || ''}
                  onChange={(v) => {
                    setStaff(v);
                    setSlot(null);
                  }}
                  options={eligible.map((s) => ({
                    value: s.id,
                    label: s.name,
                  }))}
                />
              </Field>
            </div>
            <div className="booking-slots">
              {slots.length ? (
                slots.map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setSlot(n)}
                    className={slot === n ? 'selected' : ''}
                    aria-pressed={slot === n}
                  >
                    {time(n)}
                  </button>
                ))
              ) : (
                <p>Nema slobodnih termina. Odaberite drugi dan.</p>
              )}
            </div>
            <span className="step-label">03 · VAŠI PODACI</span>
            <Field label="Ime i prezime">
              <Input
                value={client}
                onChange={(e) => setClient(e.target.value)}
                required
                maxLength={100}
                autoComplete="name"
              />
            </Field>
            <Field label="Telefon ili e-mail">
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                maxLength={60}
              />
            </Field>
            <div className="booking-total">
              <span>Ukupna cijena</span>
              <strong>{money(selected.price)}</strong>
            </div>
            <p className="form-hint">
              Plaćanje u salonu. Promjene termina dogovaraju se izravno sa
              salonom.
            </p>
            <ErrorNote error={error} />
            <Button
              className="primary-button booking-submit"
              type="submit"
              disabled={slot === null || busy}
            >
              {busy ? <LoaderCircle className="spin" /> : <Check />}Spremi
              testni termin
            </Button>
            <p className="form-hint">
              Privatni pretpregled. Nema online naplate ni slanja poruka.
            </p>
          </form>
        )}
      </div>
      <p className="booking-powered">
        S pažnjom, <span>objavi·</span>
      </p>
    </div>
  );
}
