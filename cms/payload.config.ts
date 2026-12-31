import sharp from 'sharp'
import { buildConfig } from 'payload'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import type { CollectionConfig, FieldAccess } from 'payload'
import {
  authenticateAheadTerraJwt,
  getAheadTerraToken,
  canAccessAdmin,
  canCreateDraft,
  canUpdateDraft,
  canReadCms,
} from './lib/aheadterraAuth.js'
import { s3Storage } from '@payloadcms/storage-s3'
import { PublicMedia } from './collections/PublicMedia'
import { PrivateMedia } from './collections/PrivateMedia'
import { MediaUploadReceipts } from './collections/MediaUploadReceipts'
import { MediaReconciliationLocks } from './collections/MediaReconciliationLocks'
import { WebsiteContent } from './collections/WebsiteContent'
import { WebsiteContentDrafts } from './collections/WebsiteContentDrafts'
import { WebsiteContentRevisions } from './collections/WebsiteContentRevisions'
import { WebsiteContentAudit } from './collections/WebsiteContentAudit'
import { PrintProductDrafts } from './collections/PrintProductDrafts'
import { PrintProductVersions } from './collections/PrintProductVersions'
import { PrintCatalogHistory } from './collections/PrintCatalogHistory'
import { Posts } from './collections/Posts'
import { AiBlogRuns } from './collections/AiBlogRuns'
import { AiBlogAutomations } from './collections/AiBlogAutomations'
import { BlogComments } from './collections/BlogComments'
import { AiVideoJobs } from './collections/AiVideoJobs'
import { AiVlogSettings } from './collections/AiVlogSettings'
import { AiVoiceAuditionReceipts } from './collections/AiVoiceAuditionReceipts'
import { AiVoiceAuditions } from './collections/AiVoiceAuditions'
import { VideoAssets } from './collections/VideoAssets'
import { YouTubeConnections } from './collections/YouTubeConnections'
import { FacebookConnections } from './collections/FacebookConnections'
import { PinterestConnections } from './collections/PinterestConnections'
import { LinkedInConnections } from './collections/LinkedInConnections'
import { XConnections } from './collections/XConnections'
import { ThreadsConnections } from './collections/ThreadsConnections'
import { MetaDataDeletionRequests } from './collections/MetaDataDeletionRequests'

const isAdministrator = ({ req }: any): boolean =>
  (req.user as { role?: string } | undefined)?.role === 'useradmin'

const isAdministratorField: FieldAccess = ({ req }) =>
  Boolean(req.user && (req.user as { role?: string }).role === 'useradmin')

const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    disableLocalStrategy: true,
    strategies: [{
      name: 'aheadterra-servicesdb-jwt',
      authenticate: async ({ headers }) => {
        const token = getAheadTerraToken(headers)
        const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
        const result = await authenticateAheadTerraJwt({ token, apiUrl })
        if (!result.ok || !result.user) return { user: null }
        return { user: result.user as any }
      },
    }],
    tokenExpiration: 60 * 60 * 8,
    useSessions: true,
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  admin: {
    useAsTitle: 'email',
    hidden: true,
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'useradmin',
      options: [
        { label: 'Administrator', value: 'useradmin' },
        { label: 'Expert', value: 'userexpert' },
      ],
      access: {
        create: isAdministratorField,
        update: isAdministratorField,
      },
    },
  ],
  access: {
    admin: ({ req }: any) => canAccessAdmin((req.user as { role?: string } | undefined)?.role),
    create: ({ req }: any) => (req.user as { role?: string } | undefined)?.role === 'useradmin',
    read: ({ req }: any) => (req.user as { role?: string } | undefined)?.role === 'useradmin',
    update: ({ req }: any) => (req.user as { role?: string } | undefined)?.role === 'useradmin',
    delete: ({ req }: any) => (req.user as { role?: string } | undefined)?.role === 'useradmin',
  },
}

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_CMS_URL,
  cors: [
    'https://aheadterra.com',
    'https://www.aheadterra.com',
    'https://astro.aheadterra.com',
    'https://travel.aheadterra.com',
    'https://dev.aheadterra.com',
    'https://realty.aheadterra.com',
    'https://tax.aheadterra.com',
    'https://security.aheadterra.com',
    'http://localhost:3000',
    'http://localhost:3001',
  ],
  csrf: [
    'https://aheadterra.com',
    'https://www.aheadterra.com',
    'https://astro.aheadterra.com',
    'https://travel.aheadterra.com',
    'https://dev.aheadterra.com',
    'https://realty.aheadterra.com',
    'https://tax.aheadterra.com',
    'https://security.aheadterra.com',
    'http://localhost:3000',
    'http://localhost:3001',
  ],
  secret: process.env.PAYLOAD_SECRET || '',
  admin: {
    user: 'users',
    components: {
      beforeLogin: [{ path: './app/components/AheadTerraLogin.tsx' }],
      afterNavLinks: [{ path: './app/components/AheadTerraUsersNav.tsx' }],
      graphics: {
        Logo: { path: './app/components/AheadTerraLogo.tsx' },
      },
      logout: {
        Button: { path: './app/components/AheadTerraLogout.tsx' },
      },
      views: {
        'aheadterra-users': {
          path: '/aheadterra-users',
          exact: true,
          Component: { path: './app/components/AheadTerraUsers.tsx' },
        },
      },
    },
  },
  collections: [Users, PublicMedia, PrivateMedia, MediaUploadReceipts, MediaReconciliationLocks, WebsiteContent, WebsiteContentDrafts, WebsiteContentRevisions, WebsiteContentAudit, PrintProductDrafts, PrintProductVersions, PrintCatalogHistory, Posts, BlogComments, AiBlogRuns, AiBlogAutomations, AiVideoJobs, VideoAssets, YouTubeConnections, FacebookConnections, PinterestConnections, LinkedInConnections, XConnections, ThreadsConnections, MetaDataDeletionRequests, AiVlogSettings, AiVoiceAuditionReceipts, AiVoiceAuditions],
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  sharp,
  upload: {
    requestSizeLimit: 75 * 1024 * 1024,
    safeFileNames: true,
    preserveExtension: true,
    limits: {
      fileSize: 25 * 1024 * 1024,
      files: 5,
      fields: 40,
      fieldSize: 1024 * 1024,
    },
  },
  plugins: [
    s3Storage({
      enabled: Boolean(process.env.R2_BUCKET),
      bucket: process.env.R2_BUCKET || 'aheadterra-media',
      clientUploads: false,
      useCompositePrefixes: true,
      config: {
        region: process.env.R2_REGION || 'auto',
        endpoint: process.env.R2_ENDPOINT,
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
        },
      },
      collections: {
        'public-media': {
          prefix: 'aheadterra/media/public',
          disablePayloadAccessControl: true,
        },
        'private-media': {
          prefix: 'aheadterra/media/private',
          disablePayloadAccessControl: true,
          signedDownloads: { expiresIn: 300 },
        },
      },
    }),
  ],
})
