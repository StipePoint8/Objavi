import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
  primaryKey,
} from 'drizzle-orm/sqlite-core';
export const salons = sqliteTable(
  'salons',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    ownerName: text('owner_name').notNull(),
    city: text('city').notNull(),
    address: text('address').notNull().default(''),
    phone: text('phone').notNull().default(''),
    bookingMode: text('booking_mode').notNull().default('native'),
    bookingUrl: text('booking_url').notNull().default(''),
    brand: text('brand').notNull().default('plum'),
    demo: integer('demo').notNull().default(1),
    seeded: integer('seeded').notNull().default(0),
    openMinute: integer('open_minute').notNull().default(540),
    closeMinute: integer('close_minute').notNull().default(1080),
  },
  (t) => [uniqueIndex('salons_owner').on(t.ownerId)],
);
export const services = sqliteTable(
  'services',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    name: text('name').notNull(),
    price: integer('price').notNull(),
    duration: integer('duration').notNull(),
    category: text('category').notNull(),
  },
  (t) => [index('services_salon').on(t.salonId)],
);
export const staff = sqliteTable(
  'staff',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    name: text('name').notNull(),
    category: text('category').notNull(),
  },
  (t) => [index('staff_salon').on(t.salonId)],
);
export const appointments = sqliteTable(
  'appointments',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    client: text('client').notNull(),
    phone: text('phone').notNull().default(''),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id),
    staffId: text('staff_id')
      .notNull()
      .references(() => staff.id),
    date: text('date').notNull(),
    start: integer('start').notNull(),
    end: integer('end').notNull(),
    status: text('status').notNull().default('confirmed'),
    price: integer('price').notNull(),
    source: text('source').notNull(),
    demo: integer('demo').notNull().default(0),
  },
  (t) => [index('appointments_salon_date').on(t.salonId, t.date)],
);
export const occupancy = sqliteTable(
  'occupancy',
  {
    salonId: text('salon_id').notNull(),
    staffId: text('staff_id').notNull(),
    date: text('date').notNull(),
    minute: integer('minute').notNull(),
    appointmentId: text('appointment_id')
      .notNull()
      .references(() => appointments.id),
  },
  (t) => [
    primaryKey({ columns: [t.salonId, t.staffId, t.date, t.minute] }),
    index('occupancy_appointment').on(t.appointmentId),
  ],
);
export const media = sqliteTable(
  'media',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    name: text('name').notNull(),
    mime: text('mime').notNull(),
    size: integer('size').notNull(),
    storageKey: text('storage_key').notNull(),
    demo: integer('demo').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('media_salon').on(t.salonId)],
);
export const drafts = sqliteTable(
  'drafts',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    mediaId: text('media_id')
      .notNull()
      .references(() => media.id),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id),
    title: text('title').notNull(),
    caption: text('caption').notNull(),
    layout: text('layout').notNull(),
    status: text('status').notNull().default('draft'),
    scheduledFor: text('scheduled_for').notNull().default(''),
    demo: integer('demo').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('drafts_salon').on(t.salonId)],
);
export const campaigns = sqliteTable(
  'campaigns',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id),
    name: text('name').notNull(),
    area: text('area').notNull(),
    budget: integer('budget').notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    status: text('status').notNull().default('draft'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('campaigns_salon').on(t.salonId)],
);
export const imports = sqliteTable(
  'imports',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    rows: text('rows').notNull(),
    status: text('status').notNull().default('review'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('imports_salon').on(t.salonId)],
);

export const audiencePlans = sqliteTable(
  'audience_plans',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id),
    title: text('title').notNull(),
    area: text('area').notNull(),
    approach: text('approach').notNull(),
    reason: text('reason').notNull(),
    hypothesis: text('hypothesis').notNull(),
    offer: text('offer').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('audience_plans_salon').on(t.salonId)],
);
export const opportunities = sqliteTable(
  'opportunities',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    sourceUrl: text('source_url').notNull().default(''),
    evidence: text('evidence').notNull(),
    reason: text('reason').notNull(),
    permission: text('permission').notNull().default('research'),
    permissionNote: text('permission_note').notNull().default(''),
    message: text('message').notNull().default(''),
    status: text('status').notNull().default('saved'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('opportunities_salon').on(t.salonId)],
);
export const campaignReports = sqliteTable(
  'campaign_reports',
  {
    id: text('id').primaryKey(),
    salonId: text('salon_id')
      .notNull()
      .references(() => salons.id),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    spend: integer('spend'),
    reach: integer('reach'),
    impressions: integer('impressions'),
    clicks: integer('clicks'),
    inquiries: integer('inquiries'),
    bookings: integer('bookings'),
    attended: integer('attended'),
    value: integer('value'),
    sourceNote: text('source_note').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('reports_campaign').on(t.campaignId),
    index('reports_salon').on(t.salonId),
  ],
);
