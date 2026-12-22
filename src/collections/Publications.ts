import type { CollectionConfig } from 'payload'
import { publicationStaff, publishedOrStaff } from '@/lib/publication-access'
import { canonicalPublicationSlug } from '@/lib/publication-slugs'

export const Publications: CollectionConfig = {
  slug: 'publications',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', '_status', 'publishedDate', 'category'],
    description: 'Save Draft keeps unfinished changes private. Publish makes the current content public in both available languages. Unpublish withdraws it.',
  },
  access: {
    read: publishedOrStaff,
    create: publicationStaff,
    update: publicationStaff,
    delete: publicationStaff,
    readVersions: publicationStaff,
  },
  // A draft still needs its title and URL. Keep the existing D1 NOT NULL
  // constraints while allowing unfinished body content in private revisions.
  versions: { drafts: { validate: true }, maxPerDoc: 50 },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: (value: string | null | undefined) => {
        if (value && canonicalPublicationSlug(value) !== value) {
          return `This is a legacy English URL alias. Use the canonical slug: ${canonicalPublicationSlug(value)}`
        }
        return true
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'content',
      type: 'richText',
      localized: true,
    },
    {
      name: 'excerpt',
      type: 'textarea',
      localized: true,
    },
    {
      name: 'publishedDate',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: {
          pickerAppearance: 'dayOnly',
        },
      },
    },
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Analysis', value: 'analysis' },
        { label: 'Guide', value: 'guide' },
        { label: 'Commentary', value: 'commentary' },
        { label: 'Case Study', value: 'case-study' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'practiceArea',
      type: 'relationship',
      relationTo: 'practice-areas',
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'authors',
      admin: {
        position: 'sidebar',
        description:
          'Byline. Default to "Jurion & Partners Editorial Team" — only set Vo Thien Hien for articles he personally authored.',
      },
    },
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'media',
    },
  ],
}
