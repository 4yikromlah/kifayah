CREATE TABLE "app_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"ketua_name" text NOT NULL,
	"sekretaris_name" text NOT NULL,
	"bendahara_1_name" text NOT NULL,
	"bendahara_2_name" text NOT NULL,
	"rate_weekly" integer NOT NULL,
	"rate_monthly" integer NOT NULL,
	"rate_yearly" integer NOT NULL,
	"rate_death" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "citizens" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"nik" text NOT NULL,
	"birth_date" text,
	"gender" text,
	"phone" text,
	"address" text,
	"status" text DEFAULT 'Aktif',
	"is_yearly_paid" boolean DEFAULT false NOT NULL,
	"family_members" jsonb DEFAULT '[]'::jsonb,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "death_services" (
	"id" text PRIMARY KEY NOT NULL,
	"citizen_id" text,
	"citizen_name" text NOT NULL,
	"death_date" text NOT NULL,
	"funeral_date" text NOT NULL,
	"funeral_location" text NOT NULL,
	"claim_status" text NOT NULL,
	"claim_amount" integer NOT NULL,
	"notes" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "finances" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"category" text NOT NULL,
	"amount" integer NOT NULL,
	"date" text NOT NULL,
	"description" text NOT NULL,
	"citizen_id" text,
	"citizen_name" text,
	"recorded_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"total_qty" integer NOT NULL,
	"good_qty" integer NOT NULL,
	"borrowed_qty" integer NOT NULL,
	"location" text NOT NULL,
	"condition" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"role" text NOT NULL,
	"linked_citizen_id" text,
	"created_at" text NOT NULL
);
