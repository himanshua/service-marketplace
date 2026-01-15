// Use lazy dynamic imports so we don't invoke next-auth at module-eval time.
// This avoids interop issues where the compiled server bundle expects a
// callable require(...) at the top level.
export default function handler(req, res) {
  // Use Node's createRequire to load next-auth synchronously and avoid
  // ESM/CJS interop issues in the built server bundle.
  try {
    // createRequire is available from 'module'
    // use dynamic import to keep ESM compatibility at build-time
    return Promise.resolve().then(async () => {
      const mod = await import('module')
      const createRequire = mod.createRequire || (mod && mod.default && mod.default.createRequire)
      const require = createRequire ? createRequire(import.meta.url) : (name) => { throw new Error('createRequire not available') }

      const nextAuthModule = require('next-auth')
      const googleProviderMod = require('next-auth/providers/google')

      const NextAuth = nextAuthModule && nextAuthModule.default ? nextAuthModule.default : nextAuthModule
      const GoogleProvider = googleProviderMod && googleProviderMod.default ? googleProviderMod.default : googleProviderMod

      // Provide a secret for NextAuth. In production you should set NEXTAUTH_SECRET
      // to a strong value in your environment. For local development and local
      // production-mode runs we fall back to a dev secret to avoid NO_SECRET
      // errors when running the production build locally. If you deploy to a
      // real production environment, set `NEXTAUTH_SECRET` to a secure value.
      const secret = process.env.NEXTAUTH_SECRET || process.env.SECRET || 'dev-local-secret-change-me'

      const options = {
        providers: [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ],
        secret,
      }

      // Try common invocation patterns
      if (typeof NextAuth === 'function') {
        try {
          // Some builds accept (req,res,options)
          return NextAuth(req, res, options)
        } catch (e) {
          // try factory style
          const possible = NextAuth(options)
          if (typeof possible === 'function') return possible(req, res)
        }
      }

      return res.status(500).end('NextAuth handler not available')
    }).catch((err) => {
      console.error('NextAuth require/import failed', err)
      res.status(500).end('NextAuth import/require failed')
    })
  } catch (err) {
    console.error('NextAuth handler top-level failure', err)
    return res.status(500).end('NextAuth handler failure')
  }
}