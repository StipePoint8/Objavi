'use client';
/* oxlint-disable next/no-img-element -- Private originals and explicitly labelled local examples bypass public image optimization. */
/* oxlint-disable next/no-html-link-for-pages -- Auth redirects and the home reset intentionally request a fresh server session. */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  CalendarDays,
  LayoutGrid,
  Images,
  Megaphone,
  ChartNoAxesCombined,
  Settings2,
  Sparkles,
  Upload,
  ChevronRight,
  Camera,
  LoaderCircle,
  X,
  Link2,
} from 'lucide-react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CalendarView,
  ContentView,
  ResultsView,
  SettingsView,
  BookingView,
} from './views';
import {
  AppointmentFlow,
  UploadFlow,
  DraftFlow,
  NewDraftFlow,
  CampaignFlow,
  ImportFlow,
} from './flows';
import { GrowthWorkspace, MarketingReports } from './growth-workspace';
import { readStudio, updateStudio } from '@/lib/client';
import {
  time,
  mediaUrl,
  type StudioData,
  type Appointment,
  type Media,
} from '@/lib/types';
const navigation = [
  ['today', 'Moj dan', LayoutGrid],
  ['calendar', 'Termini', CalendarDays],
  ['content', 'Moj sadržaj', Images],
  ['campaigns', 'Marketing', Megaphone],
  ['results', 'Rezultati', ChartNoAxesCombined],
] as const;
type Modal =
  | { type: 'appointment'; appointment?: Appointment; date?: string }
  | { type: 'upload' }
  | { type: 'draft'; id: string }
  | { type: 'newDraft'; media: Media }
  | { type: 'campaign' }
  | { type: 'import' }
  | null;
type ModelContext = {
  registerTool: (
    tool: {
      name: string;
      title: string;
      description: string;
      inputSchema: object;
      annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
      execute: (input: unknown) => unknown;
    },
    options: { signal: AbortSignal },
  ) => void | Promise<void>;
};
function SideMenu({
  view,
  go,
  count,
}: {
  view: string;
  go: (v: string) => void;
  count: number;
}) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu className="main-navigation">
      {navigation.map(([key, label, Icon]) => (
        <SidebarMenuItem key={key}>
          <SidebarMenuButton
            className="navigation-item"
            isActive={view === key}
            onClick={() => {
              go(key);
              setOpenMobile(false);
            }}
          >
            <Icon />
            <span>{label}</span>
            {key === 'content' && <small className="nav-count">{count}</small>}
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
export function StudioApp({ initialView = 'today' }: { initialView?: string }) {
  const [data, setData] = useState<StudioData | null>(null),
    [view, setView] = useState(initialView),
    [modal, setModal] = useState<Modal>(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const current = useRef(data);
  useEffect(() => {
    current.current = data;
  }, [data]);
  const refresh = useCallback(async () => {
    try {
      const next = await readStudio();
      setData(next);
      setError('');
    } catch (e) {
      setError((e as Error).message);
      throw e;
    }
  }, []);
  useEffect(() => {
    let active = true;
    readStudio()
      .then((next) => {
        if (active) setData(next);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const act = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      const r = await updateStudio(action, payload);
      current.current = r.data;
      setData(r.data);
      return r;
    },
    [],
  );
  function go(v: string) {
    setView(v);
    setNotice('');
    if (typeof window !== 'undefined')
      window.scrollTo({ top: 0, behavior: 'instant' });
  }
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    const context = (document as Document & { modelContext?: ModelContext })
      .modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    const register = (tool: Parameters<ModelContext['registerTool']>[0]) => {
      try {
        Promise.resolve(
          context.registerTool(tool, { signal: lifecycle.signal }),
        ).catch(() => {});
      } catch {
        /* Browsers without active WebMCP keep the normal app flow. */
      }
    };
    register({
      name: 'objavi_list_appointments',
      title: 'Pregled termina',
      description:
        'Read the signed-in salon calendar for one local date. Includes status and marks illustrative sample records.',
      inputSchema: {
        type: 'object',
        properties: {
          date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
        },
        required: ['date'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute(input) {
        const p = input as { date?: string };
        if (
          !p ||
          typeof p.date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(p.date)
        )
          throw new Error('A valid local ISO date is required.');
        if (!current.current) throw new Error('Salon has not loaded.');
        return current.current.appointments
          .filter((a) => a.date === p.date)
          .map((a) => ({
            id: a.id,
            client: a.client,
            start: time(a.start),
            end: time(a.end),
            status: a.status,
            example: !!a.demo,
          }));
      },
    });
    register({
      name: 'objavi_start_appointment',
      title: 'Otvori novi termin',
      description:
        'Open the new appointment form on the calendar. This does not create a booking.',
      inputSchema: {
        type: 'object',
        properties: { date: { type: 'string' } },
        required: ['date'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute(input) {
        const p = input as { date?: string };
        if (
          !p ||
          typeof p.date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(p.date)
        )
          throw new Error('A valid local ISO date is required.');
        if (!current.current) throw new Error('Salon has not loaded.');
        if (current.current.salon.bookingMode === 'external')
          throw new Error(
            'Appointments are managed in the connected external booking system.',
          );
        setView('calendar');
        setModal({ type: 'appointment', date: p.date });
        return { formOpened: true, bookingCreated: false };
      },
    });
    return () => lifecycle.abort();
  }, []);
  if (!data)
    return (
      <div className="loading-studio">
        <a href="/" className="wordmark">
          objavi<span>·</span>
        </a>
        <h1>
          Vaš salon,
          <br />
          <em>na svom mjestu.</em>
        </h1>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <div className="row-actions">
              <Button
                className="primary-button"
                onClick={() => refresh().catch(() => {})}
              >
                Pokušaj ponovno
              </Button>
              <a
                className="text-link"
                href="/signin-with-chatgpt?return_to=/"
                target="_top"
              >
                Prijava
              </a>
            </div>
          </>
        ) : (
          <>
            <p>Pripremamo vaš raspored i sadržaj.</p>
            <Skeleton className="h-3 w-48" />
            <Skeleton className="h-3 w-32" />
            <LoaderCircle className="spin" />
          </>
        )}
      </div>
    );
  const salon = data.salon;
  const today = data.appointments.filter(
    (a) => a.date === data.today && a.status !== 'cancelled',
  );
  const draft = data.drafts[0],
    draftMedia = draft
      ? data.media.find((m) => m.id === draft.mediaId)
      : undefined;
  const activeDraft =
    modal?.type === 'draft'
      ? data.drafts.find((d) => d.id === modal.id)
      : undefined;
  const modalView = (
    <>
      {modal?.type === 'appointment' && (
        <AppointmentFlow
          data={data}
          act={act}
          appointment={modal.appointment}
          initialDate={modal.date}
          onClose={() => setModal(null)}
        />
      )}{' '}
      {modal?.type === 'upload' && (
        <UploadFlow onClose={() => setModal(null)} onUploaded={refresh} />
      )}{' '}
      {activeDraft && (
        <DraftFlow
          data={data}
          act={act}
          draft={activeDraft}
          onClose={() => setModal(null)}
        />
      )}{' '}
      {modal?.type === 'newDraft' && (
        <NewDraftFlow
          data={data}
          act={act}
          media={modal.media}
          onClose={() => setModal(null)}
          onCreated={(id) => setModal({ type: 'draft', id })}
        />
      )}{' '}
      {modal?.type === 'campaign' && (
        <CampaignFlow data={data} act={act} onClose={() => setModal(null)} />
      )}{' '}
      {modal?.type === 'import' && (
        <ImportFlow data={data} act={act} onClose={() => setModal(null)} />
      )}
    </>
  );
  if (view === 'booking')
    return (
      <>
        <BookingView data={data} act={act} onBack={() => go('calendar')} />
        {modalView}
      </>
    );
  return (
    <SidebarProvider
      style={{ '--sidebar-width': '244px' } as React.CSSProperties}
    >
      <Sidebar className="studio-sidebar">
        <SidebarHeader className="brand-space">
          <a className="wordmark" href="/">
            objavi<span>·</span>
          </a>
          <span className="brand-caption">VAŠ SALON. VAŠ POTPIS.</span>
        </SidebarHeader>
        <SidebarContent>
          <div className="salon-switch">
            <span className="salon-avatar">{salon.name[0].toLowerCase()}</span>
            <div>
              <strong>{salon.name}</strong>
              <small>
                {salon.demo ? 'Primjer salona · ' : ''}
                {salon.city}
              </small>
            </div>
          </div>
          <SideMenu view={view} go={go} count={data.drafts.length} />
        </SidebarContent>
        <SidebarFooter className="sidebar-bottom">
          <div className="quiet-help">
            <Sparkles size={18} />
            <span>
              Malo manje obaveza.
              <br />
              Više vašeg vremena.
            </span>
          </div>
          <Button
            variant="ghost"
            className="settings-link"
            onClick={() => go('settings')}
          >
            <Settings2 /> Moj salon <ChevronRight />
          </Button>
          <div className="owner-row">
            <span className="owner-avatar">{salon.ownerName[0]}</span>
            <span>
              {salon.ownerName}
              <small>Profil salona</small>
            </span>
          </div>
        </SidebarFooter>
      </Sidebar>
      <main className="studio-main">
        <header className="topbar">
          <div className="topbar-location">
            <SidebarTrigger className="mobile-menu" />
            <span>{salon.name}</span>
            <span className="slash">/</span>
            <strong>
              {navigation.find((x) => x[0] === view)?.[1] || 'Moj salon'}
            </strong>
          </div>
          <div className="row-actions">
            <button
              className="booking-preview-button"
              onClick={() => go('booking')}
            >
              <Link2 size={15} />
              <span>Pogled klijenta</span>
            </button>
            <span className="preview-pill">
              {salon.demo ? 'Primjer salona' : 'Privatni salon'}
            </span>
          </div>
        </header>
        <div className="workspace">
          {notice && (
            <output className="success-note">
              <span>{notice}</span>
              <button
                aria-label="Zatvori obavijest"
                onClick={() => setNotice('')}
              >
                <X size={16} />
              </button>
            </output>
          )}
          {view === 'today' && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">
                    {new Intl.DateTimeFormat('hr-HR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })
                      .format(new Date(data.today + 'T12:00:00'))
                      .toUpperCase()}
                  </p>
                  <h1>
                    Dobar dan, <em>{salon.ownerName}.</em>
                  </h1>
                  <p>Sve za vaš salon, na jednom mirnom mjestu.</p>
                </div>
                <Button
                  className="primary-button"
                  onClick={() =>
                    salon.bookingMode === 'external'
                      ? go('booking')
                      : setModal({ type: 'appointment' })
                  }
                  aria-label="Novi termin"
                >
                  <Plus /> Novi termin
                </Button>
              </div>
              <div className="overview-grid">
                <section className="creation-card">
                  <div className="creation-copy">
                    <span className="eyebrow">
                      OD VAŠEG RADA DO DOBRE OBJAVE
                    </span>
                    <h2>
                      Što ste danas
                      <br />
                      <em>stvorili?</em>
                    </h2>
                    <p>
                      Dodajte fotografije ili kratke snimke.
                      <br />
                      Dajte svom radu prostor da zablista.
                    </p>
                    <Button
                      className="primary-button"
                      onClick={() => setModal({ type: 'upload' })}
                    >
                      <Upload /> Dodaj svoj rad <ArrowUpRight />
                    </Button>
                    <span className="upload-hint">
                      Privatna galerija · do 20 MB po datoteci
                    </span>
                  </div>
                  <div className="creation-photos">
                    <img
                      className="photo-back"
                      src="/images/hair-demo.png"
                      alt="Ilustrativni primjer frizure"
                    />
                    <div className="photo-front">
                      <img
                        src="/images/manicure-demo.png"
                        alt="Ilustrativni primjer manikure"
                      />
                      <span>
                        <Camera size={14} /> Vaš prepoznatljiv stil
                      </span>
                    </div>
                    <span className="sample-caption">
                      Ilustrativni primjeri
                    </span>
                  </div>
                </section>
                <section className="today-card">
                  <div className="section-top">
                    <div>
                      <p className="eyebrow">DANAS U SALONU</p>
                      <h2>Vaš raspored</h2>
                    </div>
                    <CalendarDays size={20} />
                  </div>
                  {today.length ? (
                    today.slice(0, 3).map((a) => (
                      <button
                        className="appointment-row"
                        key={a.id}
                        onClick={() =>
                          setModal({ type: 'appointment', appointment: a })
                        }
                      >
                        <span className="appointment-time">
                          {time(a.start)}
                        </span>
                        <span
                          className={
                            'appointment-dot ' +
                            (data.services.find((s) => s.id === a.serviceId)
                              ?.category === 'hair'
                              ? 'sand'
                              : 'rose')
                          }
                        />
                        <span className="appointment-person">
                          <strong>{a.client}</strong>
                          <small>
                            {
                              data.services.find((s) => s.id === a.serviceId)
                                ?.name
                            }
                            {a.demo ? ' · primjer' : ''}
                          </small>
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    ))
                  ) : (
                    <div className="today-empty">
                      <p>Danas još nema termina.</p>
                      <button
                        className="text-link"
                        onClick={() =>
                          salon.bookingMode === 'external'
                            ? go('booking')
                            : setModal({ type: 'appointment' })
                        }
                      >
                        Dodaj prvi termin <Plus size={15} />
                      </button>
                    </div>
                  )}
                  <button className="text-link" onClick={() => go('calendar')}>
                    Otvori kalendar <ArrowRight size={16} />
                  </button>
                </section>
              </div>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">MALI KORACI, LIJEP KONTINUITET</p>
                  <h2>Spremno za vaš potpis</h2>
                </div>
                <button className="text-link" onClick={() => go('content')}>
                  Sav sadržaj <ArrowRight size={16} />
                </button>
              </div>
              <div className="bottom-grid">
                {draft && draftMedia ? (
                  <div className="mini-content">
                    {draftMedia.mime.startsWith('video/') ? (
                      <video
                        src={mediaUrl(draftMedia)}
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <img src={mediaUrl(draftMedia)} alt={draftMedia.name} />
                    )}
                    <div>
                      <span className="subtle-pill">
                        {draft.demo
                          ? 'Primjer objave'
                          : draft.status === 'ready'
                            ? 'Spremno za objavu'
                            : 'Vaš nacrt'}
                      </span>
                      <h3>{draft.title}</h3>
                      <p>Portfolio · Instagram + Facebook</p>
                      <button
                        className="text-link"
                        onClick={() =>
                          setModal({ type: 'draft', id: draft.id })
                        }
                      >
                        Uredi objavu <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mini-content empty-content">
                    <Images size={32} />
                    <div>
                      <h3>Vaša sljedeća dobra objava.</h3>
                      <p>Dodajte rad i odaberite predložak.</p>
                      <button
                        className="text-link"
                        onClick={() => setModal({ type: 'upload' })}
                      >
                        Dodaj rad <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
                <div className="marketing-note">
                  <span className="soft-icon">
                    <Megaphone size={22} />
                  </span>
                  <div>
                    <span className="eyebrow">PROSTOR ZA NOVE KLIJENTE</span>
                    <h3>Vaš sljedeći korak.</h3>
                    <p>
                      Lokalna kampanja, jasan budžet i jednostavan put do
                      rezervacije.
                    </p>
                    <button
                      className="text-link"
                      onClick={() => go('campaigns')}
                    >
                      Pripremi kampanju <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
          {view === 'calendar' && (
            <CalendarView
              data={data}
              onNew={(date) =>
                salon.bookingMode === 'external'
                  ? go('booking')
                  : setModal({ type: 'appointment', date })
              }
              onEdit={(appointment) =>
                setModal({ type: 'appointment', appointment })
              }
              onImport={() => setModal({ type: 'import' })}
            />
          )}
          {view === 'content' && (
            <ContentView
              data={data}
              onUpload={() => setModal({ type: 'upload' })}
              onDraft={(d) => setModal({ type: 'draft', id: d.id })}
              onMedia={(media) => setModal({ type: 'newDraft', media })}
            />
          )}
          {view === 'campaigns' && (
            <GrowthWorkspace
              data={data}
              act={act}
              onNew={() => setModal({ type: 'campaign' })}
              onBooking={() => go('booking')}
            />
          )}
          {view === 'results' && (
            <>
              <ResultsView data={data} onMarketing={() => go('campaigns')} />
              <MarketingReports data={data} act={act} />
            </>
          )}
          {view === 'settings' && (
            <SettingsView data={data} act={act} notify={setNotice} />
          )}
          <footer className="workspace-footer">
            S pažnjom za vaš posao.<span>objavi·</span>
          </footer>
        </div>
      </main>
      {modalView}
    </SidebarProvider>
  );
}
