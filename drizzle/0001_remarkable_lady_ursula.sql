CREATE TABLE `audience_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`service_id` text NOT NULL,
	`title` text NOT NULL,
	`area` text NOT NULL,
	`approach` text NOT NULL,
	`reason` text NOT NULL,
	`hypothesis` text NOT NULL,
	`offer` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `audience_plans_salon` ON `audience_plans` (`salon_id`);--> statement-breakpoint
CREATE TABLE `campaign_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`spend` integer,
	`reach` integer,
	`impressions` integer,
	`clicks` integer,
	`inquiries` integer,
	`bookings` integer,
	`attended` integer,
	`value` integer,
	`source_note` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reports_campaign` ON `campaign_reports` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `reports_salon` ON `campaign_reports` (`salon_id`);--> statement-breakpoint
CREATE TABLE `opportunities` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`source_url` text DEFAULT '' NOT NULL,
	`evidence` text NOT NULL,
	`reason` text NOT NULL,
	`permission` text DEFAULT 'research' NOT NULL,
	`permission_note` text DEFAULT '' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'saved' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `opportunities_salon` ON `opportunities` (`salon_id`);