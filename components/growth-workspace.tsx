'use client';
import { useState, type ReactNode } from 'react';
import {
  Target,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Search,
  HeartHandshake,
  MessageCircle,
  Copy,
  Check,
  Compass,
  Sparkles,
  FileChartColumn,
  Wallet,
  Trash2,
  Save,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Field, Choice, Blank, ErrorNote } from './fields';
import { MarketingView } from './views';
import { type Act, download, csvCell } from '@/lib/client';
import {
  type StudioData,
  type AudiencePlan,
  type Opportunity,
  type CampaignReport,
  money,
} from '@/lib/types';
import {
  audienceIdeas,
  partnerExamples,
  outreachDraft,
  reportMetrics,
} from '@/lib/growth';
function Editor({
  title,
  description,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent className="studio-dialog growth-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
function DeleteAction({
  label,
  onDelete,
}: {
  label: string;
  onDelete: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="ghost" type="button" size="sm" />}
      >
        <Trash2 size={15} /> Ukloni
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ukloniti {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            Zapis će se trajno ukloniti iz ovog salona. Ako osoba ne želi
            kontakt, zadržite zapis sa statusom „Ne kontaktirati” radi
            sprječavanja ponovnog kontakta.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Odustani</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete}>Ukloni zapis</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
export function GrowthWorkspace({
  data,
  act,
  onNew,
  onBooking,
}: {
  data: StudioData;
  act: Act;
  onNew: () => void;
  onBooking: () => void;
}) {
  return (
    <Tabs defaultValue="campaigns" className="growth-workspace">
      <TabsList className="growth-tabs">
        <TabsTrigger value="campaigns">Kampanje</TabsTrigger>
        <TabsTrigger value="audiences">Publike i plan</TabsTrigger>
        <TabsTrigger value="opportunities">
          Prilike <span className="tab-count">{data.opportunities.length}</span>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="campaigns">
        <MarketingView
          data={data}
          act={act}
          onNew={onNew}
          onBooking={onBooking}
        />
      </TabsContent>
      <TabsContent value="audiences">
        <AudienceView data={data} act={act} />
      </TabsContent>
      <TabsContent value="opportunities">
        <OpportunitiesView data={data} act={act} />
      </TabsContent>
    </Tabs>
  );
}
function AudienceView({ data, act }: { data: StudioData; act: Act }) {
  const [editing, setEditing] = useState<Partial<AudiencePlan> | null>(null),
    [error, setError] = useState('');
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DOBRA PUBLIKA IMA DOBAR RAZLOG</p>
          <h1>
            Kome pričamo.
            <br />
            <em>I zašto baš njima.</em>
          </h1>
          <p>
            Jasan prijedlog za vaš salon. Svaka pretpostavka ima način provjere.
          </p>
        </div>
        <span className="growth-orbit">
          <Target size={40} />
        </span>
      </div>
      <div className="audience-grid">
        {audienceIdeas.map((idea, i) => (
          <article className="audience-card" key={idea.key}>
            <div className="section-top">
              <span className="idea-number">0{i + 1}</span>
              <span className="subtle-pill">{idea.label}</span>
            </div>
            <h2>{idea.title}</h2>
            <p>{idea.reason}</p>
            <button
              className="text-link"
              onClick={() =>
                setEditing({
                  serviceId: data.services[0]?.id,
                  title: idea.title,
                  area:
                    data.salon.city +
                    ' · područje koje je lako dostupno salonu',
                  approach: idea.key,
                  reason: idea.reason,
                  hypothesis: idea.hypothesis,
                  offer: idea.offer,
                })
              }
            >
              Prilagodi mom salonu <ArrowRight size={17} />
            </button>
          </article>
        ))}
      </div>
      <div className="notice growth-note">
        <Compass size={23} />
        <p>
          Hashtag je trag za temu sadržaja, a ne popis potencijalnih klijenata.
          Dostupne interese, lokaciju i granice publike provjerit ćemo u
          povezanom oglasnom računu prije pokretanja. U ovoj verziji spremate
          plan.
        </p>
      </div>
      <section className="panel">
        <div className="section-top">
          <h2>Vaši planovi publike</h2>
          <span>{data.audiencePlans.length} spremljeno</span>
        </div>
        {data.audiencePlans.length ? (
          <div className="saved-plan-list">
            {data.audiencePlans.map((p) => (
              <button key={p.id} onClick={() => setEditing(p)}>
                <span className="soft-icon">
                  <Target size={20} />
                </span>
                <div>
                  <h3>{p.title}</h3>
                  <p>
                    {data.services.find((s) => s.id === p.serviceId)?.name} ·{' '}
                    {p.area}
                  </p>
                  <small>{p.hypothesis}</small>
                </div>
                <ArrowUpRight size={19} />
              </button>
            ))}
          </div>
        ) : (
          <Blank
            title="Počnite jednim dobrim planom."
            description="Odaberite ideju iznad. Za mali budžet predlažemo jednu lokalnu publiku i jasan put do rezervacije."
          />
        )}
      </section>
      <ErrorNote error={error} />
      {editing && (
        <AudienceEditor
          data={data}
          initial={editing}
          act={act}
          onClose={() => setEditing(null)}
          onError={setError}
        />
      )}
    </>
  );
}
function AudienceEditor({
  data,
  initial,
  act,
  onClose,
  onError,
}: {
  data: StudioData;
  initial: Partial<AudiencePlan>;
  act: Act;
  onClose: () => void;
  onError: (e: string) => void;
}) {
  const [form, setForm] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const change = (key: string, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));
  return (
    <Editor
      title="Vaš plan publike"
      description="Spremanje plana ne pokreće oglase. Razlog i provjera ostaju vidljivi uz svaki prijedlog."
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
            await act('saveAudiencePlan', { ...form });
            onClose();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Naziv plana">
          <Input
            required
            maxLength={100}
            value={form.title || ''}
            onChange={(e) => change('title', e.target.value)}
          />
        </Field>
        <Field label="Usluga">
          <Choice
            label="Usluga"
            value={form.serviceId || ''}
            onChange={(v) => change('serviceId', v)}
            options={data.services.map((s) => ({ value: s.id, label: s.name }))}
          />
        </Field>
        <Field label="Kome i gdje">
          <Input
            required
            maxLength={150}
            value={form.area || ''}
            onChange={(e) => change('area', e.target.value)}
          />
        </Field>
        <Field label="Zašto ova publika">
          <Textarea
            required
            maxLength={1000}
            rows={3}
            value={form.reason || ''}
            onChange={(e) => change('reason', e.target.value)}
          />
        </Field>
        <Field label="Što nudimo">
          <Textarea
            required
            maxLength={500}
            rows={2}
            value={form.offer || ''}
            onChange={(e) => change('offer', e.target.value)}
          />
        </Field>
        <Field label="Kako ćemo provjeriti ima li smisla">
          <Textarea
            required
            maxLength={1000}
            rows={4}
            value={form.hypothesis || ''}
            onChange={(e) => change('hypothesis', e.target.value)}
          />
        </Field>
        <p className="form-hint">
          Publika se ne ocjenjuje brojem lajkova. Pratimo kvalitetu upita,
          dolaske, trošak i slobodan kapacitet salona.
        </p>
        <ErrorNote error={error} />
        <div className="row-actions">
          <Button type="submit" className="primary-button" disabled={busy}>
            <Save />
            Spremi plan
          </Button>
          {form.id && (
            <DeleteAction
              label="plan"
              onDelete={() => {
                act('deleteAudiencePlan', { id: form.id })
                  .then(onClose)
                  .catch((e) => onError(e.message));
              }}
            />
          )}
        </div>
      </form>
    </Editor>
  );
}
const stageNames: Record<string, string> = {
  saved: 'Za provjeru',
  contacted: 'Kontaktirano',
  replied: 'Odgovoreno',
  booked: 'Dovelo do rezervacije',
  do_not_contact: 'Ne kontaktirati',
};
function OpportunitiesView({ data, act }: { data: StudioData; act: Act }) {
  const [editing, setEditing] = useState<Partial<Opportunity> | null>(null),
    [filter, setFilter] = useState('all'),
    [error, setError] = useState('');
  const [query, setQuery] = useState('organizatori vjenčanja');
  const contacts = data.opportunities.filter(
    (o) => filter === 'all' || o.kind === filter,
  );
  const start = (kind = 'partner', reason = '') =>
    setEditing({
      name: '',
      kind,
      sourceUrl: '',
      evidence: '',
      reason,
      permission: kind === 'partner' ? 'research' : kind,
      permissionNote: '',
      message: '',
      status: 'saved',
    });
  const searches = [
    ['organizatori vjenčanja', 'Vjenčanja'],
    ['poslovni portreti fotograf', 'Poslovni portreti'],
    ['coworking poslovni centar', 'Ljudi u susjedstvu'],
    ['salon vjenčanica', 'Bridal saloni'],
    ['plesna škola prvi ples', 'Prvi ples'],
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">PRILIKE IZVAN UOBIČAJENOG KRUGA</p>
          <h1>
            Novi klijenti.
            <br />
            <em>Na promišljen način.</em>
          </h1>
          <p>Otkrijte partnere, sačuvajte upite i pripremite osobnu poruku.</p>
        </div>
        <Button className="primary-button" onClick={() => start()}>
          <Plus />
          Dodaj priliku
        </Button>
      </div>
      <div className="opportunity-hero">
        <div>
          <span className="subtle-pill">MALI KORAK, DOBAR RAZLOG</span>
          <h2>
            Vaš sljedeći klijent
            <br />
            možda upravo bira <em>fotografa.</em>
          </h2>
          <p>
            Razmišljamo o trenucima kada ljudima treba vaš rad. Poslovni
            portret, vjenčanje ili događaj mogu otvoriti dobru partnersku priču.
          </p>
        </div>
        <div className="opportunity-symbol">
          <HeartHandshake size={72} />
          <span>prava preporuka.</span>
        </div>
      </div>
      <section className="panel discovery-panel">
        <div className="section-top">
          <div>
            <h2>Gdje tražiti sljedeću priliku</h2>
            <p>Pretraga javnih poslovnih izvora za {data.salon.city}.</p>
          </div>
          <Search size={23} />
        </div>
        <div className="search-chips">
          {searches.map(([q, label]) => (
            <button
              key={q}
              onClick={() => setQuery(q)}
              aria-pressed={q === query}
              className={q === query ? 'active' : ''}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="search-input-row">
          <Input
            aria-label="Pojmovi za istraživanje partnera"
            value={query}
            maxLength={120}
            onChange={(e) => setQuery(e.target.value)}
          />
          <a
            className="link-button"
            target="_blank"
            rel="noopener noreferrer"
            href={
              'https://www.google.com/search?q=' +
              encodeURIComponent(query + ' ' + data.salon.city)
            }
          >
            Otvori pretragu <ArrowUpRight size={17} />
          </a>
        </div>
        <p className="form-hint">
          Pretraga se otvara u novom prozoru. Priliku dodajte nakon provjere
          izvora; rezultati se ne uvoze automatski.
        </p>
      </section>
      <section className="researched-section">
        <div className="section-top">
          <h2>Tri vrste lokalnih partnera</h2>
        </div>
        <div className="partner-grid">
          {partnerExamples.map((example) => (
            <article className="partner-card" key={example.name}>
              <HeartHandshake size={22} />
              <h3>{example.name}</h3>
              <p>{example.reason}</p>
              <a
                href={
                  'https://www.google.com/search?q=' +
                  encodeURIComponent(example.name + ' ' + data.salon.city)
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Otvori pretragu <ArrowUpRight size={14} />
              </a>
              <Button
                variant="outline"
                onClick={() => start('partner', example.reason)}
              >
                Dodaj priliku
              </Button>
            </article>
          ))}
        </div>
      </section>
      <section className="panel opportunity-pipeline">
        <div className="section-top">
          <div>
            <h2>Od prilike do razgovora</h2>
            <p>
              Statuse evidentirate vi. Kopiranje poruke se ne računa kao slanje.
            </p>
          </div>
          <Choice
            label="Vrsta prilike"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Sve prilike' },
              { value: 'partner', label: 'Partneri' },
              { value: 'inbound', label: 'Primljeni upiti' },
              { value: 'opt_in', label: 'Uz privolu' },
            ]}
          />
        </div>
        <div className="pipeline-counts">
          {['saved', 'contacted', 'replied', 'booked'].map((status) => (
            <div key={status}>
              <strong>
                {data.opportunities.filter((o) => o.status === status).length}
              </strong>
              <span>{stageNames[status]}</span>
            </div>
          ))}
        </div>
        {contacts.length ? (
          <div className="opportunity-list">
            {contacts.map((o) => (
              <button key={o.id} onClick={() => setEditing(o)}>
                <div className="contact-initial">{o.name.slice(0, 1)}</div>
                <div>
                  <h3>{o.name}</h3>
                  <p>{o.reason}</p>
                  <small>
                    {o.kind === 'partner'
                      ? 'Poslovni partner'
                      : o.kind === 'inbound'
                        ? 'Osoba je poslala upit'
                        : 'Zabilježena privola'}
                  </small>
                </div>
                <span
                  className={
                    'subtle-pill ' +
                    (o.status === 'do_not_contact' ? 'muted' : '')
                  }
                >
                  {stageNames[o.status]}
                </span>
                <ArrowUpRight size={18} />
              </button>
            ))}
          </div>
        ) : (
          <Blank
            title="Ovdje čuvate dobre prilike."
            description="Dodajte javni poslovni izvor, upit koji ste primili ili kontakt s dopuštenjem. Ne spremamo popise pratitelja niti pogađamo osobne događaje."
          />
        )}
        <div className="row-actions">
          <Button variant="outline" onClick={() => start('inbound')}>
            <MessageCircle />
            Dodaj primljeni upit
          </Button>
          <Button variant="ghost" onClick={() => start('opt_in')}>
            Dodaj kontakt uz privolu
          </Button>
        </div>
      </section>
      <ErrorNote error={error} />
      {editing && (
        <OpportunityEditor
          data={data}
          initial={editing}
          act={act}
          onClose={() => setEditing(null)}
          onError={setError}
        />
      )}
    </>
  );
}
function OpportunityEditor({
  data,
  initial,
  act,
  onClose,
  onError,
}: {
  data: StudioData;
  initial: Partial<Opportunity>;
  act: Act;
  onClose: () => void;
  onError: (e: string) => void;
}) {
  const [form, setForm] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [copied, setCopied] = useState(false);
  const change = (key: string, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setCopied(false);
  };
  const eligible =
    form.permission !== 'research' &&
    (form.permissionNote || '').trim().length >= 8 &&
    form.status !== 'do_not_contact';
  return (
    <Editor
      title={form.id ? 'Vaša prilika' : 'Nova prilika'}
      description="Sačuvajte izvor, razlog i dopušten način kontakta. Objavi ne šalje poruke."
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
            await act('saveOpportunity', { ...form });
            onClose();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field
          label={
            form.kind === 'partner' ? 'Naziv partnera' : 'Ime / oznaka kontakta'
          }
        >
          <Input
            required
            value={form.name || ''}
            maxLength={120}
            onChange={(e) => change('name', e.target.value)}
          />
        </Field>
        <Field label="Vrsta prilike">
          <Choice
            label="Vrsta prilike"
            value={form.kind || 'partner'}
            onChange={(v) => {
              setForm((f) => ({
                ...f,
                kind: v,
                permission: v === 'partner' ? 'research' : v,
                permissionNote: '',
                status: 'saved',
              }));
            }}
            options={[
              { value: 'partner', label: 'Poslovni partner' },
              { value: 'inbound', label: 'Primljeni osobni upit' },
              { value: 'opt_in', label: 'Osoba s marketinškom privolom' },
            ]}
          />
        </Field>
        <Field
          label="Poveznica izvora"
          hint={
            form.kind === 'partner'
              ? 'Službena poslovna stranica, bez privatnih profila.'
              : 'Neobavezno. Ne unosite privatni sadržaj razgovora.'
          }
        >
          <Input
            type="url"
            required={form.kind === 'partner'}
            value={form.sourceUrl || ''}
            maxLength={500}
            placeholder="https://"
            onChange={(e) => change('sourceUrl', e.target.value)}
          />
        </Field>
        <Field label="Što izvor potvrđuje i kada ste ga provjerili">
          <Textarea
            required
            maxLength={1000}
            rows={2}
            value={form.evidence || ''}
            onChange={(e) => change('evidence', e.target.value)}
          />
        </Field>
        <Field label="Zašto je ovo dobra prilika">
          <Textarea
            required
            maxLength={1000}
            rows={2}
            value={form.reason || ''}
            onChange={(e) => change('reason', e.target.value)}
          />
        </Field>
        {form.kind === 'partner' && (
          <Field label="Možemo li kontaktirati?">
            <Choice
              label="Osnova kontakta"
              value={form.permission || 'research'}
              onChange={(v) => change('permission', v)}
              options={[
                {
                  value: 'research',
                  label: 'Još istražujem; dopuštenje nije potvrđeno',
                },
                {
                  value: 'invited',
                  label: 'Potvrđen poziv ili dopuštenje za suradnju',
                },
              ]}
            />
          </Field>
        )}
        <Field
          label={
            form.kind === 'inbound'
              ? 'Datum, kanal i opseg primljenog upita'
              : form.kind === 'opt_in'
                ? 'Datum, kanal i opseg privole'
                : 'Bilješka o pozivu za suradnju'
          }
          hint="Javno objavljena adresa ili hashtag sami po sebi ne znače dopuštenje za marketing."
        >
          <Textarea
            required={form.permission !== 'research'}
            rows={2}
            maxLength={1000}
            value={form.permissionNote || ''}
            onChange={(e) => change('permissionNote', e.target.value)}
          />
        </Field>
        <div className="outreach-box">
          <div className="section-top">
            <h3>Poruka vašim riječima</h3>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              disabled={!eligible}
              onClick={() =>
                change(
                  'message',
                  outreachDraft(
                    form.kind || 'partner',
                    data.salon,
                    data.services[0],
                  ),
                )
              }
            >
              <Sparkles size={15} />
              Predloži tekst
            </Button>
          </div>
          <Textarea
            rows={6}
            maxLength={2200}
            aria-label="Nacrt osobne poruke"
            value={form.message || ''}
            onChange={(e) => change('message', e.target.value)}
          />
          <div className="section-top">
            <small>
              {eligible
                ? 'Uredite i pošaljite sami u prikladnom kanalu.'
                : 'Prvo zabilježite upit, privolu ili poziv za suradnju.'}
            </small>
            <Button
              variant="outline"
              type="button"
              size="sm"
              disabled={!eligible || !form.message}
              onClick={async () => {
                try {
                  const saved = await act('saveOpportunity', { ...form });
                  if (saved.result?.id)
                    setForm((f) => ({ ...f, id: String(saved.result?.id) }));
                  await navigator.clipboard.writeText(form.message || '');
                  setCopied(true);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}{' '}
              {copied ? 'Kopirano' : 'Kopiraj'}
            </Button>
          </div>
        </div>
        <Field label="Status koji ste osobno potvrdili">
          <Choice
            label="Status kontakta"
            value={form.status || 'saved'}
            onChange={(v) => change('status', v)}
            options={Object.entries(stageNames).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
        <p className="form-hint">
          „Dovelo do rezervacije” je vaša bilješka, ne automatski pripisan ili
          naplaćen termin. Za dolazak koristite kalendar.
        </p>
        <ErrorNote error={error} />
        <div className="row-actions">
          <Button type="submit" className="primary-button" disabled={busy}>
            <Save />
            Spremi priliku
          </Button>
          {form.id && (
            <DeleteAction
              label="priliku"
              onDelete={() => {
                act('deleteOpportunity', { id: form.id })
                  .then(onClose)
                  .catch((e) => onError(e.message));
              }}
            />
          )}
        </div>
      </form>
    </Editor>
  );
}
const reportFields = [
  ['spend', 'Potrošnja oglasa (€)'],
  ['reach', 'Jedinstveni doseg'],
  ['impressions', 'Prikazi'],
  ['clicks', 'Klikovi na poveznicu'],
  ['inquiries', 'Primljeni upiti'],
  ['bookings', 'Pripisane rezervacije'],
  ['attended', 'Pripisani dolasci'],
  ['value', 'Vrijednost tih usluga (€)'],
] as const;
export function MarketingReports({
  data,
  act,
}: {
  data: StudioData;
  act: Act;
}) {
  const [selected, setSelected] = useState(''),
    [edit, setEdit] = useState(false),
    [fee, setFee] = useState('249'),
    [contribution, setContribution] = useState('25'),
    [adBudget, setAdBudget] = useState('250');
  const campaign =
      data.campaigns.find((c) => c.id === selected) || data.campaigns[0],
    report = data.reports.find((r) => r.campaignId === campaign?.id),
    metrics = report ? reportMetrics(report) : null;
  const valid =
    [fee, contribution, adBudget].every(
      (x) => x.trim() !== '' && Number.isFinite(Number(x)) && Number(x) >= 0,
    ) && Number(contribution) > 0;
  const needed = valid
    ? Math.ceil((Number(fee) + Number(adBudget)) / Number(contribution))
    : null;
  const n = (v: number | null | undefined) =>
    v === null || v === undefined
      ? '—'
      : new Intl.NumberFormat('hr-HR').format(v);
  const cost = (v: number | null | undefined) =>
    v === null || v === undefined ? '—' : money(v);
  return (
    <section className="growth-report-section">
      <div className="section-top">
        <div>
          <p className="eyebrow">OD PRVOG POGLEDA DO STVARNOG DOLASKA</p>
          <h2>Gdje odlazi vaš marketinški budžet.</h2>
          <p>Jedna kampanja, jedno razdoblje i vidljiv izvor svake brojke.</p>
        </div>
        <FileChartColumn size={28} />
      </div>
      <div className="panel">
        <div className="section-top">
          <Choice
            label="Kampanja za izvještaj"
            value={campaign?.id || ''}
            onChange={setSelected}
            options={data.campaigns.map((c) => ({
              value: c.id,
              label: c.name,
            }))}
          />
          <Button
            variant="outline"
            disabled={!campaign}
            onClick={() => setEdit(true)}
          >
            <Plus /> {report ? 'Uredi izvještaj' : 'Dodaj izvještaj'}
          </Button>
        </div>
        <div className="report-source">
          <span className="subtle-pill">
            {report
              ? 'Ručni unos · nepotvrđeno API-jem'
              : 'Oglasni račun nije povezan'}
          </span>
          <p>
            {report
              ? `${report.startDate} — ${report.endDate} · ažurirano ${new Date(report.updatedAt).toLocaleDateString('hr-HR')}`
              : 'Podatke možete unijeti iz stvarnog izvještaja. Prazno znači da podatak nedostaje.'}
          </p>
        </div>
        <div className="marketing-metric-grid">
          {[
            ['Potrošeno na oglase', cost(report?.spend)],
            ['Jedinstveni doseg', n(report?.reach)],
            ['Prikazi oglasa', n(report?.impressions)],
            ['Klikovi na poveznicu', n(report?.clicks)],
            ['Primljeni upiti', n(report?.inquiries)],
            ['Pripisane rezervacije', n(report?.bookings)],
            ['Pripisani dolasci', n(report?.attended)],
            ['Vrijednost usluga', cost(report?.value)],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <div className="derived-metrics">
          {[
            [
              'Stopa klika',
              metrics?.ctr === null || !metrics
                ? '—'
                : metrics.ctr.toFixed(2) + ' %',
            ],
            ['Cijena po kliku', cost(metrics?.cpc)],
            ['Cijena po upitu', cost(metrics?.cpl)],
            ['Cijena po dolasku', cost(metrics?.cpa)],
            [
              'Prosječna učestalost',
              metrics?.frequency === null || !metrics
                ? '—'
                : metrics.frequency.toFixed(2),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        {report && (
          <div className="report-evidence">
            <strong>Izvor i način pripisivanja</strong>
            <p>{report.sourceNote}</p>
            <Button
              variant="ghost"
              onClick={() => {
                const rows = [
                  ['Kampanja', campaign?.name],
                  ['Razdoblje', report.startDate + ' — ' + report.endDate],
                  ['Izvor', 'Ručni unos'],
                  ...reportFields.map(([k, label]) => [
                    label,
                    report[k] === null
                      ? ''
                      : k === 'spend' || k === 'value'
                        ? String(report[k]! / 100)
                        : String(report[k]),
                  ]),
                  ['Napomena', report.sourceNote],
                ];
                download(
                  new Blob(
                    [
                      '\uFEFF' +
                        rows.map((r) => r.map(csvCell).join(',')).join('\r\n'),
                    ],
                    { type: 'text/csv;charset=utf-8' },
                  ),
                  'objavi-marketing.csv',
                );
              }}
            >
              Preuzmi izvještaj
            </Button>
          </div>
        )}
        <p className="form-hint">
          Ne zbrajamo doseg različitih kanala. Vrijednost usluga nije dobit.
          Pripisana rezervacija nije dokaz da je oglas uzrokovao dodatnu
          rezervaciju. Klikovi, upiti i dolasci mogu imati različite vremenske
          okvire.
        </p>
      </div>
      <div className="economics-card">
        <div>
          <span className="soft-icon">
            <Wallet />
          </span>
          <h2>
            Koliko dodatnih dolazaka
            <br />
            treba opravdati ulaganje?
          </h2>
          <p>
            Planirajte s iznosom koji ostaje nakon varijabilnih troškova rada i
            materijala. Primjeri iznosa su promjenjivi; ovo nije prognoza.
          </p>
        </div>
        <div>
          <div className="economics-inputs">
            {[
              ['Mjesečna usluga (€)', fee, setFee],
              ['Oglasi za isti mjesec (€)', adBudget, setAdBudget],
              ['Doprinos po dolasku (€)', contribution, setContribution],
            ].map(([label, value, set]) => (
              <Field key={String(label)} label={String(label)}>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={String(value)}
                  onChange={(e) => (set as (v: string) => void)(e.target.value)}
                />
              </Field>
            ))}
          </div>
          <div className="economics-answer">
            <strong>{needed === null ? '—' : needed}</strong>
            <p>
              dodatnih ostvarenih dolazaka
              <br />
              <small>
                Za pokriće usluge i oglasa, prije ostalih fiksnih troškova i
                poreza.
              </small>
            </p>
          </div>
        </div>
      </div>
      {edit && campaign && (
        <ReportEditor
          campaignId={campaign.id}
          data={data}
          initial={report}
          act={act}
          onClose={() => setEdit(false)}
        />
      )}
    </section>
  );
}
function ReportEditor({
  campaignId,
  data,
  initial,
  act,
  onClose,
}: {
  campaignId: string;
  data: StudioData;
  initial?: CampaignReport;
  act: Act;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Record<string, string>>(() => ({
      startDate: initial?.startDate || data.today.slice(0, 8) + '01',
      endDate: initial?.endDate || data.today,
      sourceNote: initial?.sourceNote || '',
      ...Object.fromEntries(
        reportFields.map(([k]) => [
          k,
          initial?.[k] === null || initial?.[k] === undefined
            ? ''
            : String(
                k === 'spend' || k === 'value' ? initial[k]! / 100 : initial[k],
              ),
        ]),
      ),
    })),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const change = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <Editor
      title="Izvještaj kampanje"
      description="Unesite stvarne podatke iz izvještaja i navedite izvor. Nepoznate podatke ostavite prazne."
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
            await act('saveCampaignReport', {
              campaignId,
              startDate: form.startDate,
              endDate: form.endDate,
              sourceNote: form.sourceNote,
              ...Object.fromEntries(
                reportFields.map(([k]) => [
                  k,
                  form[k] === ''
                    ? null
                    : k === 'spend' || k === 'value'
                      ? Math.round(Number(form[k]) * 100)
                      : Number(form[k]),
                ]),
              ),
            });
            onClose();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="two-fields">
          <Field label="Od">
            <Input
              type="date"
              required
              max={data.today}
              value={form.startDate}
              onChange={(e) => change('startDate', e.target.value)}
            />
          </Field>
          <Field label="Do">
            <Input
              type="date"
              required
              max={data.today}
              value={form.endDate}
              onChange={(e) => change('endDate', e.target.value)}
            />
          </Field>
        </div>
        <div className="two-fields">
          {reportFields.map(([k, label]) => (
            <Field key={k} label={label}>
              <Input
                type="number"
                min="0"
                step={k === 'spend' || k === 'value' ? '0.01' : '1'}
                value={form[k]}
                placeholder="Nema podatka"
                onChange={(e) => change(k, e.target.value)}
              />
            </Field>
          ))}
        </div>
        <Field
          label="Izvor, definicija upita i način pripisivanja rezervacija"
          hint="Npr. naziv izvoza i računa, datumi, UTM/kod preporuke ili izjava klijenta, prozor pripisivanja te kako su potvrđeni dolasci."
        >
          <Textarea
            rows={4}
            required
            minLength={10}
            maxLength={1500}
            value={form.sourceNote}
            onChange={(e) => change('sourceNote', e.target.value)}
          />
        </Field>
        <p className="form-hint">
          Spremate jedan aktualni izvještaj po kampanji. Uređivanje zamjenjuje
          prethodne iznose i razdoblje. Ne mijenja kalendar ni stanje oglasa.
        </p>
        <ErrorNote error={error} />
        <Button type="submit" className="primary-button" disabled={busy}>
          <Save />
          Spremi izvještaj
        </Button>
      </form>
    </Editor>
  );
}
