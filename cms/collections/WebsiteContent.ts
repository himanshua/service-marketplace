import type { CollectionConfig, Field } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { capturePrintProductBeforeChange, capturePrintProductBeforeDelete, recordPrintProductChange, recordPrintProductDelete, requirePrintProductDeleteTransaction, requirePrintProductTransaction } from '../lib/printProductHistoryHooks.js'
import { printProductSlugFromRecord } from '../lib/printProductSnapshot.js'
import { nativeSeoFields } from '../fields/nativeSeo.js'
import { reusableBlocks } from '../fields/reusableBlocks.js'

function isPrintContent(record: any): boolean {
  return record?.siteKey === 'print'
}

function isPrintProductContent(record: any): boolean {
  return isPrintContent(record) && (
    (record.pageKey === 'print-store' && record.sectionKey === 'product-catalog')
    || Boolean(printProductSlugFromRecord(record))
  )
}

function isAdministrator(req: any): boolean {
  return req?.user?.role === 'useradmin'
}

function requirePrivateDraftWorkflow({ data, originalDoc, operation, req }: any) {
  if (req?.context?.allowWebsiteContentImport === true) return data
  if (operation === 'create' && isPrintContent(data)) return data
  if (operation === 'update' && isPrintContent(originalDoc) && (!data?.siteKey || data.siteKey === 'print')) return data
  if (operation === 'delete' && isPrintProductContent(originalDoc)) return data
  throw new Error('WebsiteContent must be changed through the authenticated private-draft workflow.')
}

export const WebsiteContent: CollectionConfig = {
  slug: 'website-content',
  labels: {
    singular: 'Website Content',
    plural: 'Website Content',
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['siteKey', 'pageKey', 'sectionKey', 'title', 'visible', 'sortOrder', 'updatedAt'],
    components: {
      edit: {
        beforeDocumentControls: [{ path: './app/components/WebsiteContentControls.tsx' }],
      },
    },
  },
  fields: [
    {
      name: 'siteKey',
      type: 'select',
      required: true,
      options: [
        { label: 'AheadTerra Main', value: 'aheadterra' },
        { label: 'Astrology', value: 'astro' },
        { label: 'Travel', value: 'travel' },
        { label: 'Development', value: 'dev' },
        { label: 'Realty', value: 'realty' },
        { label: 'Tax', value: 'tax' },
        { label: 'Security', value: 'security' },
        { label: 'Print Store', value: 'print' },
      ],
      index: true,
    },
    { name: 'pageKey', type: 'text', required: true, index: true, admin: { description: 'Stable page identifier, for example: homepage, print-store, travel-home.' } },
    { name: 'sectionKey', type: 'text', required: true, index: true, admin: { description: 'Stable section identifier, for example: hero, about, print-preview.' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'published',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
      index: true,
    },
    { name: 'publishedAt', type: 'date', index: true },
    { name: 'scheduledAt', type: 'date', index: true, admin: { description: 'Optional future publication time.' } },
    { name: 'title', type: 'text' },
    { name: 'subtitle', type: 'textarea' },
    { name: 'richContent', type: 'richText', editor: lexicalEditor({}) },
    { name: 'ctaLabel', type: 'text' },
    { name: 'ctaHref', type: 'text' },
    { name: 'ctaExternal', type: 'checkbox', defaultValue: false },
    {
      name: 'image',
      type: 'relationship',
      relationTo: 'public-media' as any,
      required: false,
      hasMany: false,
      admin: { description: 'Select an existing public-media image. The relationship may be reused across sections.' },
    },
    { name: 'imageAltOverride', type: 'text', admin: { description: 'Optional; otherwise the selected public-media alt text is used.' } },
    { name: 'fallbackImageSrc', type: 'text', admin: { description: 'Existing local fallback path, for example /images/Ganesha1.JPG.' } },
    {
      name: 'objectFit',
      type: 'select',
      defaultValue: 'cover',
      options: [
        { label: 'Cover', value: 'cover' },
        { label: 'Contain', value: 'contain' },
        { label: 'Fill', value: 'fill' },
      ],
    },
    { name: 'width', type: 'number', min: 1 },
    { name: 'height', type: 'number', min: 1 },
    { name: 'loading', type: 'select', defaultValue: 'lazy', options: [{ label: 'Lazy', value: 'lazy' }, { label: 'Eager', value: 'eager' }] },
    { name: 'visible', type: 'checkbox', defaultValue: true, index: true },
    { name: 'sortOrder', type: 'number', defaultValue: 0, index: true },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Repeatable Item', plural: 'Repeatable Items' },
      maxRows: 100,
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'text', type: 'textarea' },
        { name: 'image', type: 'relationship', relationTo: 'public-media' as any, hasMany: false },
        { name: 'linkLabel', type: 'text' },
        { name: 'linkHref', type: 'text' },
        { name: 'sortOrder', type: 'number', defaultValue: 0 },
      ],
      admin: { description: 'Optional repeatable content for catalogs, zodiac mappings or other ordered lists.' },
    },
    { name: 'seoTitle', type: 'text', admin: { description: 'Optional CMS-managed page title override.' } },
    { name: 'seoDescription', type: 'textarea', admin: { description: 'Optional CMS-managed page description override.' } },
    { name: 'printPricing', type: 'json', admin: { description: 'Optional Print Store product-specific pricing configuration. Omit to use the existing shared price table.' } },
    {
      name: 'seoKeywords',
      type: 'array',
      maxRows: 30,
      fields: [{ name: 'keyword', type: 'text', required: true }],
    },
    nativeSeoFields() as Field,
    reusableBlocks as Field,
    { name: 'canonicalUrl', type: 'text', admin: { description: 'Optional canonical URL override.' } },
    { name: 'visualContractVersion', type: 'number', min: 0, admin: { description: 'Optional rendered visual-contract version. Existing records default to version 0.' } },
    { name: 'visualContract', type: 'json', admin: { description: 'Optional code-to-editor reconciliation metadata for supported visual bindings.' } },
    { name: 'sourceOverlay', type: 'json', admin: { description: 'Canonical visual source overlay plus inert, validated code drafts. JavaScript and React/JSX drafts are never rendered or executed publicly.' } },
    { name: 'codeConfiguration', type: 'json', admin: { description: 'Validated inert code-management scope configuration. These records never execute automatically and require an explicit reviewed pipeline before public activation.' } },
    { name: 'contentVersion', type: 'number', defaultValue: 1, min: 1, index: true, admin: { readOnly: true } },
    {
      name: '_printArchivedAt',
      type: 'date',
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
  ],
  access: {
    admin: ({ req }: any) => req.user?.role === 'useradmin',
    read: (args: any) => {
      const req = args?.req
      if (req?.user?.role === 'useradmin') return true
      if (req?.user?.role === 'userexpert') return { status: { equals: 'published' } }
      return { status: { equals: 'published' } }
    },
    create: ({ req, data }: any) => isAdministrator(req) && isPrintContent(data),
    update: ({ req, data }: any) => isAdministrator(req) && (!data?.siteKey || data.siteKey === 'print')
      ? { siteKey: { equals: 'print' } }
      : false,
    delete: ({ req }: any) => isAdministrator(req) ? { siteKey: { equals: 'print' } } : false,
  },
  hooks: {
    beforeChange: [requirePrivateDraftWorkflow, requirePrintProductTransaction, capturePrintProductBeforeChange],
    beforeDelete: [
      async ({ id, req }: any) => {
        const originalDoc = await req.payload.findByID({
          collection: 'website-content',
          id,
          depth: 0,
          overrideAccess: true,
          req,
        })
        return requirePrivateDraftWorkflow({ originalDoc, operation: 'delete', req })
      },
      requirePrintProductDeleteTransaction,
      capturePrintProductBeforeDelete,
    ],
    afterChange: [recordPrintProductChange],
    afterDelete: [recordPrintProductDelete],
    beforeValidate: [
      async ({ data, operation, originalDoc, req }: any) => {
        const existingRecord = operation === 'update' ? originalDoc : data
        if (!isPrintContent(existingRecord) && req?.context?.allowWebsiteContentImport !== true) {
          throw new Error('WebsiteContent must be changed through the authenticated private-draft workflow.')
        }
        if (!data?.status) data.status = 'published'
        if (data.status === 'published') data.publishedAt = data.publishedAt || new Date().toISOString()
        data.contentVersion = operation === 'create'
          ? 1
          : Number(originalDoc?.contentVersion || 0) + 1

        if (!data?.siteKey || !data?.pageKey || !data?.sectionKey) return data

        const existing = await req.payload.find({
          collection: 'website-content',
          overrideAccess: true,
          where: {
            and: [
              { siteKey: { equals: data.siteKey } },
              { pageKey: { equals: data.pageKey } },
              { sectionKey: { equals: data.sectionKey } },
            ],
          },
          limit: 2,
        })

        const duplicate = existing.docs.find((doc: any) =>
          operation === 'create' || doc.id !== originalDoc?.id
        )

        if (duplicate) {
          throw new Error(`WebsiteContent already exists for ${data.siteKey}/${data.pageKey}/${data.sectionKey}`)
        }

        return data
      },
    ],
  },
}
