import AiVideoStudioPageClient from './AiVideoStudioPageClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'AI Video Studio | AheadTerra Admin',
  robots: { index: false, follow: false },
}

export default function AiVideoStudioPage() {
  return <AiVideoStudioPageClient />
}
