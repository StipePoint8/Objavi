'use client';
/* oxlint-disable next/no-img-element -- Uploaded originals are private and must not pass through a public image optimizer. */
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import {
  Upload,
  Check,
  Download,
  Film,
  Copy,
  ArrowRight,
  CalendarDays,
  ImagePlus,
  LoaderCircle,
  ShieldCheck,
  FileSpreadsheet,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Field, Choice, ErrorNote, Blank } from './fields';
import {
  time,
  money,
  mediaUrl,
  type StudioData,
  type Appointment,
  type Draft,
  type Media,
  type ImportRow,
} from '@/lib/types';
import { type Act, download } from '@/lib/client';
import { exportImage, exportMotion } from '@/lib/render-media';

function Frame({
  title,
  description,
  children,
  onClose,
  wide = false,
  busy = false,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
  busy?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent className={'studio-dialog ' + (wide ? 'dialog-wide' : '')}>
        <DialogHeader>
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          <DialogDescription className="dialog-description">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function AppointmentFlow({
  data,
  act,
  onClose,
  appointment,
  initialDate,
}: {
  data: StudioData;
  act: Act;
  onClose: () => void;
  appointment?: Appointment;
  initialDate?: string;
}) {
  const [service, setService] = useState(
      appointment?.serviceId || data.services[0].id,
    ),
    [staff, setStaff] = useState(appointment?.staffId || ''),
    [date, setDate] = useState(appointment?.date || initialDate || data.today),
    [start, setStart] = useState(time(appointment?.start ?? 600)),
    [client, setClient] = useState(appointment?.client || ''),
    [phone, setPhone] = useState(appointment?.phone || ''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const id = useRef(appointment?.id || crypto.randomUUID());
  const selected = data.services.find((s) => s.id === service)!;
  const eligible = data.staff.filter(
    (s) => s.category === selected.category || s.category === 'all',
  );
  useEffect(() => {
    if (!eligible.some((s) => s.id === staff)) setStaff(eligible[0]?.id || '');
  }, [service, staff, eligible]);
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await act(appointment ? 'updateAppointment' : 'createAppointment', {
        id: id.current,
        serviceId: service,
        staffId: staff,
        date,
        start,
        client,
        phone,
      });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function status(status: string) {
    setBusy(true);
    setError('');
    try {
      await act('updateAppointment', { id: appointment!.id, status });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame
      title={appointment ? 'Detalji termina' : 'Novi termin'}
      description={
        appointment
          ? 'Promijenite vrijeme ili označite ishod dolaska.'
          : 'Dodajte rezervaciju iz poziva, poruke ili salona.'
      }
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={submit} className="flow-form">
        <div className="form-grid">
          <Field label="Klijent">
            <Input
              value={client}
              onChange={(e) => setClient(e.target.value)}
              required
              disabled={!!appointment}
              maxLength={100}
            />
          </Field>
          <Field label="Telefon ili kontakt">
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!!appointment}
              maxLength={60}
            />
          </Field>
        </div>
        {!appointment ? (
          <Field label="Usluga">
            <Choice
              label="Usluga"
              value={service}
              onChange={setService}
              options={data.services.map((s) => ({
                value: s.id,
                label: s.name + ' · ' + money(s.price),
              }))}
            />
          </Field>
        ) : (
          <div className="fact-strip">
            {selected.name}
            <strong>{money(appointment.price)}</strong>
          </div>
        )}
        <div className="form-grid">
          <Field label="Datum">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </Field>
          <Field label="Početak">
            <Input
              type="time"
              step="900"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="Djelatnik">
          <Choice
            label="Djelatnik"
            value={staff}
            onChange={setStaff}
            options={eligible.map((s) => ({ value: s.id, label: s.name }))}
          />
        </Field>
        <p className="form-hint">
          <ClockIcon /> {selected.duration} min · radno vrijeme{' '}
          {time(data.salon.openMinute)}–{time(data.salon.closeMinute)}
        </p>
        <ErrorNote error={error} />
        <div className="dialog-actions">
          <Button className="primary-button" type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="spin" /> : <Check />}
            {appointment ? 'Spremi promjenu' : 'Spremi termin'}
          </Button>
        </div>
      </form>
      {appointment && (
        <div className="appointment-status-actions">
          <Button
            variant="outline"
            disabled={busy}
            // oxlint-disable-next-line react/react-compiler -- Compiler invariant in the status callback; handler is checked by TypeScript and HTTP integration tests.
            onClick={() => status('attended')}
          >
            Klijent je došao
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => status('no_show')}
          >
            Nije došao
          </Button>
          <Button
            variant="ghost"
            className="danger-link"
            disabled={busy}
            onClick={() => status('cancelled')}
          >
            Otkaži termin
          </Button>
        </div>
      )}
    </Frame>
  );
}
function ClockIcon() {
  return <CalendarDays size={16} />;
}

export function UploadFlow({
  onClose,
  onUploaded,
}: {
  onClose: () => void;
  onUploaded: () => Promise<void>;
}) {
  const [files, setFiles] = useState<File[]>([]),
    [permission, setPermission] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  function choose(list: FileList | null) {
    if (list) {
      const next = Array.from(list);
      if (next.length > 10) {
        setError('Dodajte do 10 datoteka odjednom.');
        return;
      }
      setFiles(next);
      setError('');
    }
  }
  async function submit() {
    setBusy(true);
    setError('');
    let completed = 0;
    try {
      for (const file of files) {
        if (file.size > 20 * 1024 * 1024)
          throw new Error(file.name + ': najviše 20 MB po datoteci.');
        const r = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
            'X-File-Name': encodeURIComponent(file.name),
            'X-Media-Permission': 'confirmed',
          },
          body: file,
        });
        const j = (await r.json()) as { error?: string };
        if (!r.ok) throw new Error(j.error || 'Datoteka nije spremljena.');
        completed++;
        setProgress(Math.round((completed / files.length) * 100));
      }
      await onUploaded();
      onClose();
    } catch (e) {
      setFiles((current) => current.slice(completed));
      setError((e as Error).message);
      if (completed) await onUploaded();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame
      title="Dodajte svoj rad."
      description="Dobra objava počinje onim što već stvarate."
      onClose={onClose}
      busy={busy}
    >
      <div
        className="drop-zone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!busy) choose(e.dataTransfer.files);
        }}
      >
        <span className="upload-circle">
          <ImagePlus size={28} />
        </span>
        <h3>Fotografije i kratke snimke</h3>
        <p>Povucite datoteke ili ih odaberite s uređaja.</p>
        <input
          ref={input}
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm"
          multiple
          onChange={(e) => choose(e.target.files)}
          disabled={busy}
        />
        <Button
          variant="outline"
          onClick={() => input.current?.click()}
          disabled={busy}
        >
          Odaberi datoteke
        </Button>
        <small>Do 10 datoteka · najviše 20 MB po datoteci</small>
      </div>
      {files.length > 0 && (
        <ul className="file-list">
          {files.map((f, i) => (
            <li key={i}>
              <span>{f.name}</span>
              <small>{(f.size / 1024 / 1024).toFixed(1)} MB</small>
            </li>
          ))}
        </ul>
      )}
      <label className="consent-row" htmlFor="upload-permission">
        <Checkbox
          id="upload-permission"
          checked={permission}
          onCheckedChange={(v) => setPermission(v === true)}
          disabled={busy}
        />
        <span>
          Imam pravo koristiti ove snimke i potrebne dozvole osoba koje se vide
          na njima.
        </span>
      </label>
      <p className="form-hint">
        <ShieldCheck size={16} /> Datoteke su privatne. Dodavanje ih ne
        objavljuje.
      </p>
      {busy && <Progress value={progress} aria-label="Napredak dodavanja" />}
      <ErrorNote error={error} />
      <div className="dialog-actions">
        <Button
          className="primary-button"
          disabled={!files.length || !permission || busy}
          onClick={submit}
        >
          {busy ? <LoaderCircle className="spin" /> : <Upload />}
          {busy ? 'Spremanje…' : 'Spremi u moj sadržaj'}
        </Button>
      </div>
    </Frame>
  );
}

export function DraftFlow({
  data,
  act,
  onClose,
  draft,
}: {
  data: StudioData;
  act: Act;
  onClose: () => void;
  draft: Draft;
}) {
  const [title, setTitle] = useState(draft.title),
    [caption, setCaption] = useState(draft.caption),
    [layout, setLayout] = useState(draft.layout),
    [scheduled, setScheduled] = useState(draft.scheduledFor),
    [status, setStatus] = useState(draft.status),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState<number | null>(null),
    [copied, setCopied] = useState(false);
  const media = data.media.find((m) => m.id === draft.mediaId)!,
    service = data.services.find((s) => s.id === draft.serviceId)!;
  const edited = { ...draft, title, caption, layout };
  async function save(e?: SubmitEvent) {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      await act('saveDraft', {
        id: draft.id,
        title,
        caption,
        layout,
        status,
        scheduledFor: scheduled,
      });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function exportAsset(kind: string) {
    setBusy(true);
    setError('');
    try {
      const options = {
        media,
        draft: edited,
        salon: data.salon,
        service,
        story: kind !== 'post',
      };
      if (kind === 'motion') {
        setProgress(0);
        await exportMotion(options, setProgress);
      } else await exportImage(options);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }
  return (
    <Frame
      title="Vaš potpis, u svakom detalju."
      description="Uredite tekst, odaberite stil i preuzmite spreman sadržaj."
      onClose={onClose}
      wide
      busy={busy}
    >
      <div className="editor-grid">
        <div>
          <div className={'post-preview ' + layout}>
            <div className="post-brand">
              {data.salon.name}
              <span>{data.salon.city}</span>
            </div>
            {media.mime.startsWith('video/') ? (
              <video
                src={mediaUrl(media)}
                controls
                playsInline
                muted
                aria-label="Pregled izvornog videozapisa"
              />
            ) : (
              <img
                src={mediaUrl(media)}
                alt={media.demo ? 'Ilustrativni primjer' : media.name}
              />
            )}
            <div className="post-caption">
              <h3>{title}</h3>
              <p>
                {service.name} · {money(service.price)}
              </p>
              <span>Provjerite slobodne termine</span>
            </div>
            {!!media.demo && (
              <small className="demo-watermark">Ilustrativni primjer</small>
            )}
          </div>
          <p className="form-hint">
            Instagram · Facebook · prilagodba za Story
          </p>
        </div>
        <form onSubmit={save} className="flow-form">
          <Field label="Naslov">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              required
            />
          </Field>
          <Field label="Stil">
            <Choice
              label="Stil objave"
              value={layout}
              onChange={setLayout}
              options={[
                { value: 'editorial', label: 'Urednički · topao i elegantan' },
                { value: 'minimal', label: 'Čisti studio · jednostavan' },
                { value: 'bold', label: 'Potpis · duboka šljiva' },
              ]}
            />
          </Field>
          <Field label="Tekst uz objavu">
            <Textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={6}
              maxLength={2200}
              required
            />
          </Field>
          <button
            type="button"
            className="text-link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(caption);
                setCopied(true);
              } catch {
                setError(
                  'Kopiranje nije dostupno. Označite i kopirajte tekst.',
                );
              }
            }}
          >
            <Copy size={15} />
            {copied ? 'Tekst kopiran' : 'Kopiraj tekst'}
          </button>
          <Field
            label="Planirano vrijeme (neobavezno)"
            hint="Podsjetnik u vašem planu; objava se ne šalje automatski."
          >
            <Input
              type="datetime-local"
              value={scheduled}
              onChange={(e) => setScheduled(e.target.value)}
            />
          </Field>
          <label className="consent-row" htmlFor="draft-reviewed">
            <Checkbox
              id="draft-reviewed"
              checked={status === 'ready'}
              onCheckedChange={(v) => setStatus(v ? 'ready' : 'draft')}
            />
            <span>Tekst i podaci su pregledani. Spremno za objavu.</span>
          </label>
          <ErrorNote error={error} />
          <Button className="primary-button" type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="spin" /> : <Check />} Spremi
            izmjene
          </Button>
        </form>
      </div>
      <div className="export-strip">
        {media.mime.startsWith('video/') ? (
          <a
            className="download-link"
            href={mediaUrl(media)}
            download={media.name}
          >
            <Download size={17} />
            Preuzmi izvorni video
          </a>
        ) : (
          <>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => exportAsset('post')}
            >
              <Download /> Objava PNG
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => exportAsset('story')}
            >
              <Download /> Story PNG
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => exportAsset('motion')}
            >
              <Film /> Kratki video · 10 s
            </Button>
          </>
        )}
        <p>Preuzimanje ne objavljuje sadržaj na društvene mreže.</p>
      </div>
      {progress !== null && (
        <div aria-live="polite">
          <p className="form-hint">
            Izrada videa… {progress}% · zadržite ovu karticu otvorenom.
          </p>
          <Progress value={progress} />
        </div>
      )}
    </Frame>
  );
}

export function NewDraftFlow({
  data,
  act,
  onClose,
  media,
  onCreated,
}: {
  data: StudioData;
  act: Act;
  onClose: () => void;
  media: Media;
  onCreated: (id: string) => void;
}) {
  const [service, setService] = useState(data.services[0].id),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <Frame
      title="Od rada do objave."
      description={
        media.demo
          ? 'Odabran je ilustrativni primjer.'
          : 'Odabrana fotografija ostaje vaš stvarni rad.'
      }
      onClose={onClose}
      busy={busy}
    >
      <Field label="Koju uslugu prikazujete?">
        <Choice
          label="Usluga za objavu"
          value={service}
          onChange={setService}
          options={data.services.map((s) => ({
            value: s.id,
            label: s.name + ' · ' + money(s.price),
          }))}
        />
      </Field>
      <p className="form-hint">
        Pripremit ćemo urednički predložak i početni tekst iz vašeg cjenika.
      </p>
      <ErrorNote error={error} />
      <Button
        className="primary-button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await act('createDraft', {
              mediaId: media.id,
              serviceId: service,
            });
            onCreated(String(r.result?.id));
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <LoaderCircle className="spin" /> : <ArrowRight />} Pripremi
        objavu
      </Button>
    </Frame>
  );
}

export function CampaignFlow({
  data,
  act,
  onClose,
}: {
  data: StudioData;
  act: Act;
  onClose: () => void;
}) {
  const [service, setService] = useState(data.services[0].id),
    [area, setArea] = useState(data.salon.city + ' i okolica'),
    [budget, setBudget] = useState('250'),
    [start, setStart] = useState(data.today),
    [end, setEnd] = useState(
      new Date(new Date(data.today + 'T12:00:00').getTime() + 29 * 86400000)
        .toISOString()
        .slice(0, 10),
    ),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <Frame
      title="Prostor za nove klijente."
      description="Pripremite lokalnu kampanju za uslugu koju želite istaknuti."
      onClose={onClose}
      busy={busy}
    >
      <form
        className="flow-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            await act('createCampaign', {
              serviceId: service,
              area,
              budget: Math.round(Number(budget) * 100),
              startDate: start,
              endDate: end,
            });
            onClose();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Usluga">
          <Choice
            label="Promovirana usluga"
            value={service}
            onChange={setService}
            options={data.services.map((s) => ({ value: s.id, label: s.name }))}
          />
        </Field>
        <Field label="Područje">
          <Input
            value={area}
            onChange={(e) => setArea(e.target.value)}
            required
            maxLength={150}
          />
        </Field>
        <div className="channel-row">
          <span>Instagram</span>
          <span>Facebook</span>
          <small>Prvi kanali za lokalne oglase</small>
        </div>
        <div className="form-grid">
          <Field label="Od">
            <Input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </Field>
          <Field label="Do">
            <Input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
              min={start}
            />
          </Field>
        </div>
        <Field label="Ukupan budžet za oglase (€)">
          <Input
            type="number"
            min="50"
            max="1000"
            step="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            required
          />
        </Field>
        <div className="cost-summary">
          <div>
            <span>Predloženo oglašavanje</span>
            <strong>{money(Math.round(Number(budget || 0) * 100))}</strong>
          </div>
          <div>
            <span>Growth usluga / mjesec</span>
            <strong>249 €</strong>
          </div>
          <p>
            Budžet za oglase plaća salon svom oglasnom računu. Usluga i porezi
            obračunavaju se odvojeno.
          </p>
        </div>
        <div className="notice">
          <ShieldCheck size={19} />
          <p>
            Spremamo samo nacrt. Nema povezanog oglasnog računa, aktivnog oglasa
            ni naplate.
          </p>
        </div>
        <ErrorNote error={error} />
        <Button className="primary-button" type="submit" disabled={busy}>
          {busy ? <LoaderCircle className="spin" /> : <Check />} Spremi plan
          kampanje
        </Button>
      </form>
    </Frame>
  );
}

export function ImportFlow({
  data,
  act,
  onClose,
}: {
  data: StudioData;
  act: Act;
  onClose: () => void;
}) {
  const existing = data.imports.find((x) => x.status === 'review');
  const [id, setId] = useState(existing?.id || ''),
    [records, setRecords] = useState<ImportRow[]>(existing?.rows || []),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  function template() {
    download(
      new Blob(
        [
          'datum,pocetak,kraj,klijent,telefon,usluga,djelatnik\n' +
            data.today +
            ',15:00,16:00,Primjer klijenta,,' +
            data.services.find((s) => s.category === 'nails')?.name +
            ',' +
            data.staff.find((s) => s.category === 'nails')?.name +
            '\n',
        ],
        { type: 'text/csv;charset=utf-8' },
      ),
      'objavi-predlozak-termina.csv',
    );
  }
  async function upload(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    setError('');
    try {
      if (f.size > 500000) throw new Error('CSV može imati najviše 500 KB.');
      const r = await act('stageImport', { csv: await f.text() });
      const batch = r.data.imports.find((x) => x.id === r.result?.id)!;
      setId(batch.id);
      setRecords(batch.rows);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function change(i: number, key: keyof ImportRow, value: string | boolean) {
    setRecords((prev) =>
      prev.map((r, n) =>
        n === i
          ? {
              ...r,
              [key]: value,
              ...(key === 'reviewed' ? {} : { reviewed: false }),
            }
          : r,
      ),
    );
  }
  async function persist(commit = false) {
    setBusy(true);
    setError('');
    try {
      await act('saveImport', { id, rows: records });
      if (commit) {
        await act('commitImport', { id });
        setSuccess(true);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame
      title="Vaši termini dolaze s vama."
      description="CSV prijenos s obveznim pregledom prije upisa u kalendar."
      onClose={onClose}
      wide
      busy={busy}
    >
      {success ? (
        <Blank
          title="Termini su preneseni."
          description="Kalendar je ažuriran. Klijentima nisu slane poruke."
        >
          <Button className="primary-button" onClick={onClose}>
            Otvori kalendar
          </Button>
        </Blank>
      ) : (
        <>
          {!records.length ? (
            <>
              <div className="drop-zone">
                <FileSpreadsheet size={34} />
                <h3>Prenesite postojeći raspored</h3>
                <p>Preuzmite predložak i uskladite izvoz iz svog programa.</p>
                <input
                  type="file"
                  ref={file}
                  className="sr-only"
                  accept=".csv,text/csv"
                  onChange={(e) => upload(e.target.files?.[0])}
                />
                <div className="row-actions">
                  <Button variant="outline" onClick={template}>
                    <Download /> Predložak CSV
                  </Button>
                  <Button
                    className="primary-button"
                    disabled={busy}
                    onClick={() => file.current?.click()}
                  >
                    <Upload /> Dodaj CSV
                  </Button>
                </div>
              </div>
              <div className="notice">
                <CalendarDays size={20} />
                <p>
                  Prijenos iz snimki zaslona i OCR još nisu povezani. Možete
                  koristiti CSV ili zadržati postojeći program za rezervacije.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="import-top">
                <strong>{records.length} termina za pregled</strong>
                <span>
                  {records.filter((r) => r.reviewed).length} potvrđeno
                </span>
              </div>
              <p className="form-hint">
                Provjerite datum, početak, kraj, uslugu i djelatnika u svakom
                retku. Usluge i imena moraju odgovarati vašem salonu.
              </p>
              <div className="import-records">
                {records.map((r, i) => (
                  <div
                    className={
                      'import-record ' + (r.reviewed ? 'reviewed' : '')
                    }
                    key={i}
                  >
                    <div className="import-record-heading">
                      <strong>Termin {i + 1}</strong>
                      <label
                        className="consent-row"
                        htmlFor={'import-reviewed-' + i}
                      >
                        <Checkbox
                          id={'import-reviewed-' + i}
                          checked={r.reviewed}
                          onCheckedChange={(v) =>
                            change(i, 'reviewed', v === true)
                          }
                        />
                        <span>Provjereno</span>
                      </label>
                    </div>
                    <div className="form-grid">
                      <Field label="Klijent">
                        <Input
                          value={r.client}
                          onChange={(e) => change(i, 'client', e.target.value)}
                        />
                      </Field>
                      <Field label="Kontakt">
                        <Input
                          value={r.phone}
                          onChange={(e) => change(i, 'phone', e.target.value)}
                        />
                      </Field>
                      <Field label="Datum">
                        <Input
                          type="date"
                          value={r.date}
                          onChange={(e) => change(i, 'date', e.target.value)}
                        />
                      </Field>
                      <Field label="Djelatnik">
                        <Choice
                          label={'Djelatnik ' + (i + 1)}
                          value={r.staff}
                          onChange={(v) => change(i, 'staff', v)}
                          options={data.staff.map((x) => ({
                            value: x.name,
                            label: x.name,
                          }))}
                        />
                      </Field>
                      <Field label="Početak">
                        <Input
                          type="time"
                          step="900"
                          value={r.start}
                          onChange={(e) => change(i, 'start', e.target.value)}
                        />
                      </Field>
                      <Field label="Kraj">
                        <Input
                          type="time"
                          step="900"
                          value={r.end}
                          onChange={(e) => change(i, 'end', e.target.value)}
                        />
                      </Field>
                    </div>
                    <Field label="Usluga">
                      <Choice
                        label={'Usluga ' + (i + 1)}
                        value={r.service}
                        onChange={(v) => change(i, 'service', v)}
                        options={data.services.map((x) => ({
                          value: x.name,
                          label: x.name,
                        }))}
                      />
                    </Field>
                    <button
                      className="text-link danger-link"
                      onClick={() =>
                        setRecords((prev) => prev.filter((_, n) => n !== i))
                      }
                    >
                      Izostavi ovaj redak
                    </button>
                  </div>
                ))}
              </div>
              <div className="dialog-actions">
                <Button
                  variant="outline"
                  disabled={busy || !records.length}
                  onClick={() => persist()}
                >
                  Spremi pregled
                </Button>
                <Button
                  className="primary-button"
                  disabled={
                    busy || !records.length || records.some((r) => !r.reviewed)
                  }
                  onClick={() => persist(true)}
                >
                  {busy ? <LoaderCircle className="spin" /> : <Check />} Prenesi
                  potvrđene termine
                </Button>
              </div>
            </>
          )}
          <ErrorNote error={error} />
        </>
      )}
    </Frame>
  );
}
