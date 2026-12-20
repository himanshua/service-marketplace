import BlogAdminClient from './BlogAdminClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Manage Blog | AheadTerra Admin',
  robots: { index: false, follow: false },
}

export default function BlogAdminPage() {
  return <BlogAdminClient />
}
