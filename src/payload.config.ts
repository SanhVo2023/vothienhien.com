import { cloudflareCMSEmail } from './lib/cms-email'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { text } from 'drizzle-orm/sqlite-core'
import {
  lexicalEditor,
  HeadingFeature,
  BlockquoteFeature,
  LinkFeature,
  UnorderedListFeature,
  OrderedListFeature,
  BoldFeature,
  ItalicFeature,
  UnderlineFeature,
  StrikethroughFeature,
  InlineCodeFeature,
  HorizontalRuleFeature,
  UploadFeature,
  FixedToolbarFeature,
} from '@payloadcms/richtext-lexical'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { r2Storage } from '@payloadcms/storage-r2'
import { getBindings } from './lib/cloudflare'
import { withCollectionRevalidation, withGlobalRevalidation } from './lib/revalidate-hook'

// Collections
import { Media } from './collections/Media'
import { Users } from './collections/Users'
import { Authors } from './collections/Authors'
import { Pages } from './collections/Pages'
import { PracticeAreas } from './collections/PracticeAreas'
import { RepresentativeMatters } from './collections/RepresentativeMatters'
import { Publications } from './collections/Publications'
import { Perspectives } from './collections/Perspectives'
import { Credentials } from './collections/Credentials'
import { TimelineEvents } from './collections/TimelineEvents'
import { ContactSubmissions } from './collections/ContactSubmissions'

// Globals
import { SiteSettings } from './globals/SiteSettings'
import { ContactSettings } from './globals/ContactSettings'
import { Profile } from './globals/Profile'
import { Header } from './globals/Header'
import { Footer } from './globals/Footer'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
if (!process.env.PAYLOAD_SECRET || process.env.PAYLOAD_SECRET === 'default-secret-change-me') {
  throw new Error('PAYLOAD_SECRET must be configured before starting the CMS')
}
const bindings = await getBindings()

// Origins the admin may send authenticated (cookie) requests from. Payload only
// auto-trusts `serverURL` for CSRF, so the custom domain MUST be listed here or
// every admin mutation (save/update) 403s when accessed via that domain.
// The Worker addresses are listed too: until the domain moves to Cloudflare the
// owner signs in at the workers.dev address, and without it every save
// returned 403 (owner report, 10/12/2026).
const ADMIN_ORIGINS = [
  'https://vothienhien.com',
  'https://www.vothienhien.com',
  'https://apolo-vothienhien-com.apololawyers.workers.dev',
  'https://apolo-vothienhien-com-preview.apololawyers.workers.dev',
  process.env.NEXT_PUBLIC_SITE_URL,
  'http://localhost:3000',
].filter(Boolean) as string[]

export default buildConfig({
  email: cloudflareCMSEmail({ binding: bindings.EMAIL, from: bindings.EMAIL_FROM, name: 'Vo Thien Hien' }),
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  secret: process.env.PAYLOAD_SECRET,
  // Cloudflare Workers rejects PBKDF2 above 100,000 iterations. Payload 3.93+ supports this natively
  // (hash prefix pbkdf2-sha256-100k-v1:), replacing the node_modules patch used up to 3.91.
  auth: { passwordHashIterations: 100000 },
  cors: ADMIN_ORIGINS,
  csrf: ADMIN_ORIGINS,

  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },

  collections: [
    Users,
    ContactSubmissions,
    ...[Media, Authors, Pages, PracticeAreas, RepresentativeMatters, Publications,
      Perspectives, Credentials, TimelineEvents].map(withCollectionRevalidation),
  ],

  globals: [
    ContactSettings,
    SiteSettings,
    Profile,
    Header,
    Footer,
  ].map(withGlobalRevalidation),

  localization: {
    locales: [
      {
        label: 'Vietnamese',
        code: 'vi',
      },
      {
        label: 'English',
        code: 'en',
      },
    ],
    defaultLocale: 'vi',
    fallback: true,
  },

  editor: lexicalEditor({
    features: () => [
      HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
      BlockquoteFeature(),
      LinkFeature({ enabledCollections: ['pages'] }),
      UnorderedListFeature(),
      OrderedListFeature(),
      BoldFeature(),
      ItalicFeature(),
      UnderlineFeature(),
      StrikethroughFeature(),
      InlineCodeFeature(),
      HorizontalRuleFeature(),
      UploadFeature({ collections: { media: { fields: [] } } }),
      FixedToolbarFeature(),
    ],
  }),

  db: sqliteD1Adapter({
    binding: bindings.D1,
    afterSchemaInit: [({ schema, extendTable }) => {
      // Draft validation keeps these required. Preserve the deployed schema
      // instead of rebuilding parent tables and risking cascading data loss.
      extendTable({ table: schema.tables.publications, columns: { slug: text('slug').notNull() } })
      extendTable({ table: schema.tables.publications_locales, columns: { title: text('title').notNull() } })
      return schema
    }],
    // Schema changes must use reviewed migrations.
    push: false,
  }),
  logger: { options: { enabled: true }, destination: { write: (message: string) => console.log(message.trimEnd()) } },

  plugins: [
    seoPlugin({
      collections: [
        'publications',
        'perspectives',
        'practice-areas',
        'representative-matters',
        'pages',
      ],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) =>
        `${typeof doc?.title === 'string' ? doc.title : 'Vo Thien Hien'} | Vo Thien Hien`,
      generateDescription: ({ doc }) =>
        typeof doc?.excerpt === 'string' ? doc.excerpt : '',
    }),

    // Preserve root-level object keys; serve media through the native binding.
    r2Storage({
      bucket: bindings.R2,
      collections: { media: true },
    }),
  ],

  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },

})
