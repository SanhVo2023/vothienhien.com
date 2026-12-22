import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export const statements = [
    "CREATE TABLE `contact_settings` (\n  \t`id` integer PRIMARY KEY NOT NULL,\n  \t`enabled` integer DEFAULT false,\n  \t`turnstile_site_key` text,\n  \t`notification_email` text,\n  \t`updated_at` text,\n  \t`created_at` text\n  );",
    "CREATE TABLE `contact_settings_texts` (\n  \t`id` integer PRIMARY KEY NOT NULL,\n  \t`order` integer NOT NULL,\n  \t`parent_id` integer NOT NULL,\n  \t`path` text NOT NULL,\n  \t`text` text,\n  \tFOREIGN KEY (`parent_id`) REFERENCES `contact_settings`(`id`) ON UPDATE no action ON DELETE cascade\n  );",
    "CREATE INDEX `contact_settings_texts_order_parent` ON `contact_settings_texts` (`order`,`parent_id`);",
    "ALTER TABLE `contact_submissions` ADD `request_id` text;",
    "ALTER TABLE `contact_submissions` ADD `request_hash` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_email` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_domain` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_status` text DEFAULT \u0027not_requested\u0027;",
    "ALTER TABLE `contact_submissions` ADD `notification_attempts` numeric DEFAULT 0;",
    "ALTER TABLE `contact_submissions` ADD `notification_due_at` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_lease` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_lease_until` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_message_id` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_accepted_at` text;",
    "ALTER TABLE `contact_submissions` ADD `notification_failure` text;",
    "CREATE UNIQUE INDEX `contact_submissions_request_id_idx` ON `contact_submissions` (`request_id`);",
    "CREATE INDEX `contact_submissions_notification_status_idx` ON `contact_submissions` (`notification_status`);",
    "CREATE INDEX `contact_submissions_notification_due_at_idx` ON `contact_submissions` (`notification_due_at`);"
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.$client.batch(statements.map(statement => db.$client.prepare(statement)))
}

export async function down(): Promise<void> {
  throw new Error('Restore a verified D1 backup with its matching application version; do not drop saved enquiry delivery records.')
}
