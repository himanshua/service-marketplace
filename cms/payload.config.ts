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
  collections: [Users],
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  sharp,
})
