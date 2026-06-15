import { pgTable, text, integer, boolean, jsonb, timestamp } from 'drizzle-orm/pg-core';

// 1. Citizens Table
export const citizens = pgTable('citizens', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nik: text('nik').notNull(),
  birthDate: text('birth_date'),
  gender: text('gender'),
  phone: text('phone'),
  address: text('address'),
  status: text('status').default('Aktif'),
  isYearlyPaid: boolean('is_yearly_paid').default(false).notNull(),
  familyMembers: jsonb('family_members').default([]),
  createdAt: text('created_at').notNull(),
});

// 2. Death Services Table
export const deathServices = pgTable('death_services', {
  id: text('id').primaryKey(),
  citizenId: text('citizen_id'),
  citizenName: text('citizen_name').notNull(),
  deathDate: text('death_date').notNull(),
  funeralDate: text('funeral_date').notNull(),
  funeralLocation: text('funeral_location').notNull(),
  claimStatus: text('claim_status').notNull(), // 'Selesai' | 'Aktif' | etc
  claimAmount: integer('claim_amount').notNull(),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

// 3. Inventory Table
export const inventory = pgTable('inventory', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  totalQty: integer('total_qty').notNull(),
  goodQty: integer('good_qty').notNull(),
  borrowedQty: integer('borrowed_qty').notNull(),
  location: text('location').notNull(),
  condition: text('condition').notNull(),
  createdAt: text('created_at').notNull(),
});

// 4. Financial Transactions Table
export const finances = pgTable('finances', {
  id: text('id').primaryKey(),
  type: text('type').notNull(), // 'Income' | 'Expense'
  category: text('category').notNull(),
  amount: integer('amount').notNull(),
  date: text('date').notNull(),
  description: text('description').notNull(),
  citizenId: text('citizen_id'),
  citizenName: text('citizen_name'),
  recordedBy: text('recorded_by'),
  createdAt: text('created_at').notNull(),
});

// 5. App Settings Table (Single row)
export const appSettings = pgTable('app_settings', {
  id: integer('id').primaryKey().default(1),
  ketuaName: text('ketua_name').notNull(),
  sekretarisName: text('sekretaris_name').notNull(),
  bendahara1Name: text('bendahara_1_name').notNull(),
  bendahara2Name: text('bendahara_2_name').notNull(),
  rateWeekly: integer('rate_weekly').notNull(),
  rateMonthly: integer('rate_monthly').notNull(),
  rateYearly: integer('rate_yearly').notNull(),
  rateDeath: integer('rate_death').notNull(),
});

// 6. User Accounts Table
export const userAccounts = pgTable('user_accounts', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  username: text('username').notNull(),
  password: text('password').notNull(),
  role: text('role').notNull(), // 'admin' | 'warga'
  linkedCitizenId: text('linked_citizen_id'),
  createdAt: text('created_at').notNull(),
});

// 7. Announcements Table
export const announcements = pgTable('announcements', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  date: text('date').notNull(),
  category: text('category').notNull(), // 'Pengumuman' | 'Kegiatan' | 'Iuran' | 'Lainnya'
  authorName: text('author_name').notNull(),
  isPin: boolean('is_pin').default(false).notNull(),
  createdAt: text('created_at').notNull(),
});

