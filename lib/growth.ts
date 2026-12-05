import type { CampaignReport, Salon, Service } from './types';
export const audienceIdeas = [
  {
    key: 'local',
    title: 'Ljudi koji su vam blizu',
    label: 'Polazni plan',
    reason:
      'Kratak put do salona i raspoloživ termin često su važniji od interesa za beauty sadržaj.',
    hypothesis:
      'Jedna lokalna publika, dvije poruke: stvarni rezultat usluge i praktičan termin. Usporediti cijenu po dolasku, uz jednak način praćenja.',
    offer: 'Stvarni rad, cijena i jednostavan izbor termina.',
  },
  {
    key: 'occasion',
    title: 'Pripreme za poseban dan',
    label: 'Ideja za test',
    reason:
      'Vjenčanje ili profesionalno fotografiranje može stvoriti potrebu za uslugom. To je tema oglasa, bez zaključivanja tko se osobno udaje.',
    hypothesis:
      'Testirati poruku o pripremi za događaj prema lokalnoj široj publici. Zadržati je samo ako donosi upite koji stanu u raspored.',
    offer: 'Priprema za svečanu priliku uz dogovoreni termin.',
  },
  {
    key: 'returning',
    title: 'Ljudi koji su već pokazali interes',
    label: 'Nakon povezivanja',
    reason:
      'Vlastiti upiti i dopuštene interakcije mogu pokazati namjeru. Mali salon možda nema dovoljno veliku publiku za zaseban oglas.',
    hypothesis:
      'Provjeriti dostupnost i veličinu dopuštene publike u povezanom računu. Uvažiti odjave; ne učitavati cijeli imenik bez pravne osnove.',
    offer: 'Odgovor na konkretan upit ili podsjetnik koji je osoba zatražila.',
  },
  {
    key: 'partner',
    title: 'Preporuke pravih partnera',
    label: 'Izvan beauty kruga',
    reason:
      'Fotografi, saloni vjenčanica i organizatori događaja susreću klijente u trenutku kada im usluga može trebati.',
    hypothesis:
      'Dogovoriti mali test s jednim partnerom i vlastitim kodom preporuke. Evidentirati prihvaćene preporuke i ostvarene dolaske.',
    offer: 'Uzajamna preporuka ili dogovorena usluga prije fotografiranja.',
  },
];
export const partnerExamples = [
  {
    name: 'Organizator događanja',
    reason:
      'Priprema za vjenčanje ili svečanost može uključivati termin u salonu.',
  },
  {
    name: 'Salon vjenčanica',
    reason:
      'Probavanje vjenčanice može biti prilika za dogovor o pripremi izgleda.',
  },
  {
    name: 'Fotografski studio',
    reason:
      'Frizura prije portretnog fotografiranja može biti korisna dodatna usluga.',
  },
];
export function outreachDraft(kind: string, salon: Salon, service?: Service) {
  const line = service ? service.name.toLowerCase() : 'usluge našeg salona';
  if (kind === 'partner')
    return `Pozdrav! Ja sam ${salon.ownerName} iz salona ${salon.name} (${salon.city}). Javljam se vezano uz vaš poziv za suradnju. Voljeli bismo istražiti može li ${line} biti koristan dodatak pripremi vaših klijenata. Ako vam je relevantno, možemo poslati kratak prijedlog i stvarne primjere rada. Lijep pozdrav, ${salon.ownerName}`;
  if (kind === 'inbound')
    return `Bok! Hvala što ste se javili salonu ${salon.name}. Za ${line} rado ćemo pomoći s odabirom termina. Koji bi vam dan odgovarao? Točno vrijeme i cijenu potvrdit ćemo prije rezervacije.`;
  return `Bok! Javljamo se iz salona ${salon.name} jer ste zatražili naše obavijesti o terminima. Ako vas zanima ${line}, slobodno odgovorite pa ćemo provjeriti dostupnost. Ako više ne želite ovakve poruke, napišite „stop”.`;
}
export function reportMetrics(r: CampaignReport) {
  const cost = (n: number | null) =>
    r.spend !== null && n !== null && n > 0 ? r.spend / n : null;
  return {
    ctr:
      r.clicks !== null && r.impressions !== null && r.impressions > 0
        ? (r.clicks / r.impressions) * 100
        : null,
    cpc: cost(r.clicks),
    cpl: cost(r.inquiries),
    cpa: cost(r.attended),
    frequency:
      r.reach !== null && r.reach > 0 && r.impressions !== null
        ? r.impressions / r.reach
        : null,
  };
}
