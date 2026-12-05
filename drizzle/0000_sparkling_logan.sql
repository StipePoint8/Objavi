CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`client` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`service_id` text NOT NULL,
	`staff_id` text NOT NULL,
	`date` text NOT NULL,
	`start` integer NOT NULL,
	`end` integer NOT NULL,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`price` integer NOT NULL,
	`source` text NOT NULL,
	`demo` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`staff_id`) REFERENCES `staff`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `appointments_salon_date` ON `appointments` (`salon_id`,`date`);--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`service_id` text NOT NULL,
	`name` text NOT NULL,
	`area` text NOT NULL,
	`budget` integer NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `campaigns_salon` ON `campaigns` (`salon_id`);--> statement-breakpoint
CREATE TABLE `drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`media_id` text NOT NULL,
	`service_id` text NOT NULL,
	`title` text NOT NULL,
	`caption` text NOT NULL,
	`layout` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`scheduled_for` text DEFAULT '' NOT NULL,
	`demo` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `drafts_salon` ON `drafts` (`salon_id`);--> statement-breakpoint
CREATE TABLE `imports` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`rows` text NOT NULL,
	`status` text DEFAULT 'review' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `imports_salon` ON `imports` (`salon_id`);--> statement-breakpoint
CREATE TABLE `media` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`storage_key` text NOT NULL,
	`demo` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `media_salon` ON `media` (`salon_id`);--> statement-breakpoint
CREATE TABLE `occupancy` (
	`salon_id` text NOT NULL,
	`staff_id` text NOT NULL,
	`date` text NOT NULL,
	`minute` integer NOT NULL,
	`appointment_id` text NOT NULL,
	PRIMARY KEY(`salon_id`, `staff_id`, `date`, `minute`),
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `occupancy_appointment` ON `occupancy` (`appointment_id`);--> statement-breakpoint
CREATE TABLE `salons` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`owner_name` text NOT NULL,
	`city` text NOT NULL,
	`address` text DEFAULT '' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`booking_mode` text DEFAULT 'native' NOT NULL,
	`booking_url` text DEFAULT '' NOT NULL,
	`brand` text DEFAULT 'plum' NOT NULL,
	`demo` integer DEFAULT 1 NOT NULL,
	`seeded` integer DEFAULT 0 NOT NULL,
	`open_minute` integer DEFAULT 540 NOT NULL,
	`close_minute` integer DEFAULT 1080 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `salons_owner` ON `salons` (`owner_id`);--> statement-breakpoint
CREATE TABLE `services` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`name` text NOT NULL,
	`price` integer NOT NULL,
	`duration` integer NOT NULL,
	`category` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `services_salon` ON `services` (`salon_id`);--> statement-breakpoint
CREATE TABLE `staff` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	FOREIGN KEY (`salon_id`) REFERENCES `salons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `staff_salon` ON `staff` (`salon_id`);