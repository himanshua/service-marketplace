export default function HomePage() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <section style={{ maxWidth: 620 }}>
        <h1>AheadTerra CMS</h1>
        <p>Central content management foundation.</p>
        <a href="/admin">Open CMS Admin</a>
      </section>
    </main>
  )
}
