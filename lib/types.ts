export type Salon = {
  id: string;
  ownerId: string;
  name: string;
  ownerName: string;
  city: string;
  address: string;
  phone: string;
  bookingMode: string;
  bookingUrl: string;
  brand: string;
  demo: number;
  openMinute: number;
  closeMinute: number;
};
export type Service = {
  id: string;
  salonId: string;
  name: string;
  price: number;
  duration: number;
  category: string;
};
export type Staff = {
  id: string;
  salonId: string;
  name: string;
  category: string;
};
export type Appointment = {
  id: string;
  salonId: string;
  client: string;
  phone: string;
  serviceId: string;
  staffId: string;
  date: string;
  start: number;
  end: number;
  status: string;
  price: number;
  source: string;
  demo: number;
};
export type Media = {
  id: string;
  salonId: string;
  name: string;
  mime: string;
  size: number;
  storageKey: string;
  demo: number;
  createdAt: string;
};
export type Draft = {
  id: string;
  salonId: string;
  mediaId: string;
  serviceId: string;
  title: string;
  caption: string;
  layout: string;
  status: string;
  scheduledFor: string;
  demo: number;
  createdAt: string;
};
export type Campaign = {
  id: string;
  salonId: string;
  serviceId: string;
  name: string;
  area: string;
  budget: number;
  startDate: string;
  endDate: string;
  status: string;
  createdAt: string;
};
export type ImportRow = {
  client: string;
  phone: string;
  date: string;
  start: string;
  end: string;
  service: string;
  staff: string;
  reviewed: boolean;
};
export type ImportBatch = {
  id: string;
  salonId: string;
  rows: ImportRow[];
  status: string;
  createdAt: string;
};
export type StudioData = {
  salon: Salon;
  services: Service[];
  staff: Staff[];
  appointments: Appointment[];
  media: Media[];
  drafts: Draft[];
  campaigns: Campaign[];
  imports: ImportBatch[];
  audiencePlans: AudiencePlan[];
  opportunities: Opportunity[];
  reports: CampaignReport[];
  today: string;
  capabilities: {
    advertising: boolean;
    publishing: boolean;
    ocr: boolean;
    ai: boolean;
  };
};
export type AudiencePlan = {
  id: string;
  salonId: string;
  serviceId: string;
  title: string;
  area: string;
  approach: string;
  reason: string;
  hypothesis: string;
  offer: string;
  createdAt: string;
};
export type Opportunity = {
  id: string;
  salonId: string;
  name: string;
  kind: string;
  sourceUrl: string;
  evidence: string;
  reason: string;
  permission: string;
  permissionNote: string;
  message: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};
export type CampaignReport = {
  id: string;
  salonId: string;
  campaignId: string;
  startDate: string;
  endDate: string;
  spend: number | null;
  reach: number | null;
  impressions: number | null;
  clicks: number | null;
  inquiries: number | null;
  bookings: number | null;
  attended: number | null;
  value: number | null;
  sourceNote: string;
  updatedAt: string;
};
export const money = (cents: number) =>
  new Intl.NumberFormat('hr-HR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(cents / 100);
export const time = (minute: number) =>
  String(Math.floor(minute / 60)).padStart(2, '0') +
  ':' +
  String(minute % 60).padStart(2, '0');
export const mediaUrl = (media: Media) =>
  media.demo ? media.storageKey : '/api/media/' + media.id;
export function localToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zagreb',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
