import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

// Additive upgrade: retain article/locale IDs, relationships and source content.
// Existing records become private drafts with a reviewable version; nothing is auto-published.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  const statements = [
  "CREATE TABLE `_publications_v` (\n  \t`id` integer PRIMARY KEY NOT NULL,\n  \t`parent_id` integer,\n  \t`version_slug` text,\n  \t`version_published_date` text,\n  \t`version_category` text,\n  \t`version_practice_area_id` integer,\n  \t`version_author_id` integer,\n  \t`version_featured_image_id` integer,\n  \t`version_updated_at` text,\n  \t`version_created_at` text,\n  \t`version__status` text DEFAULT 'draft',\n  \t`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,\n  \t`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,\n  \t`snapshot` integer,\n  \t`published_locale` text,\n  \t`latest` integer,\n  \tFOREIGN KEY (`parent_id`) REFERENCES `publications`(`id`) ON UPDATE no action ON DELETE set null,\n  \tFOREIGN KEY (`version_practice_area_id`) REFERENCES `practice_areas`(`id`) ON UPDATE no action ON DELETE set null,\n  \tFOREIGN KEY (`version_author_id`) REFERENCES `authors`(`id`) ON UPDATE no action ON DELETE set null,\n  \tFOREIGN KEY (`version_featured_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null\n  );\n  ",
  "CREATE INDEX `_publications_v_parent_idx` ON `_publications_v` (`parent_id`);",
  "CREATE INDEX `_publications_v_version_version_slug_idx` ON `_publications_v` (`version_slug`);",
  "CREATE INDEX `_publications_v_version_version_practice_area_idx` ON `_publications_v` (`version_practice_area_id`);",
  "CREATE INDEX `_publications_v_version_version_author_idx` ON `_publications_v` (`version_author_id`);",
  "CREATE INDEX `_publications_v_version_version_featured_image_idx` ON `_publications_v` (`version_featured_image_id`);",
  "CREATE INDEX `_publications_v_version_version_updated_at_idx` ON `_publications_v` (`version_updated_at`);",
  "CREATE INDEX `_publications_v_version_version_created_at_idx` ON `_publications_v` (`version_created_at`);",
  "CREATE INDEX `_publications_v_version_version__status_idx` ON `_publications_v` (`version__status`);",
  "CREATE INDEX `_publications_v_created_at_idx` ON `_publications_v` (`created_at`);",
  "CREATE INDEX `_publications_v_updated_at_idx` ON `_publications_v` (`updated_at`);",
  "CREATE INDEX `_publications_v_snapshot_idx` ON `_publications_v` (`snapshot`);",
  "CREATE INDEX `_publications_v_published_locale_idx` ON `_publications_v` (`published_locale`);",
  "CREATE INDEX `_publications_v_latest_idx` ON `_publications_v` (`latest`);",
  "CREATE TABLE `_publications_v_locales` (\n  \t`version_title` text,\n  \t`version_content` text,\n  \t`version_excerpt` text,\n  \t`version_meta_title` text,\n  \t`version_meta_description` text,\n  \t`version_meta_image_id` integer,\n  \t`id` integer PRIMARY KEY NOT NULL,\n  \t`_locale` text NOT NULL,\n  \t`_parent_id` integer NOT NULL,\n  \tFOREIGN KEY (`version_meta_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null,\n  \tFOREIGN KEY (`_parent_id`) REFERENCES `_publications_v`(`id`) ON UPDATE no action ON DELETE cascade\n  );\n  ",
  "CREATE INDEX `_publications_v_version_meta_version_meta_image_idx` ON `_publications_v_locales` (`version_meta_image_id`,`_locale`);",
  "CREATE UNIQUE INDEX `_publications_v_locales_locale_parent_id_unique` ON `_publications_v_locales` (`_locale`,`_parent_id`);",
  "CREATE INDEX `_publications_v_locales_parent_id_idx` ON `_publications_v_locales` (`_parent_id`);",
  "ALTER TABLE `publications` ADD `_status` text DEFAULT 'draft';",
  "CREATE INDEX `publications__status_idx` ON `publications` (`_status`);",
  "INSERT INTO _publications_v (parent_id, version_slug, version_published_date, version_category, version_practice_area_id, version_author_id, version_featured_image_id, version_updated_at, version_created_at, version__status, latest) SELECT id, slug, published_date, category, practice_area_id, author_id, featured_image_id, updated_at, created_at, 'draft', 1 FROM publications",
  "INSERT INTO _publications_v_locales (version_title, version_content, version_excerpt, version_meta_title, version_meta_description, version_meta_image_id, _locale, _parent_id) SELECT l.title, l.content, l.excerpt, l.meta_title, l.meta_description, l.meta_image_id, l._locale, v.id FROM publications_locales l JOIN _publications_v v ON v.parent_id = l._parent_id"
]
  await db.$client.batch(statements.map(statement => db.$client.prepare(statement)))
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  void _args
  throw new Error('Publication rollback is blocked: preserve draft history and publication policy. Restore a validated database backup with matching application code, or write a forward migration.')
}
