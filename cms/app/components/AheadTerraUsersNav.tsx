export default function AheadTerraUsersNav({ user }: { user?: { role?: string } }) {
  const activeUser = user?.role

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ padding: '12px 12px 6px', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.62 }}>
        Dashboard
      </div>
      <a
        className="nav__link"
        href="/admin"
        style={{ textDecoration: 'none' }}
      >
        <span className="nav__link-label">Overview</span>
      </a>

      {activeUser === 'useradmin' ? (
        <>
          <div style={{ padding: '16px 12px 6px', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.62 }}>
            User Management
          </div>
          <a
            className="nav__link"
            href="/admin/aheadterra-users"
            style={{ textDecoration: 'none' }}
          >
            <span className="nav__link-label">AheadTerra Users</span>
          </a>
        </>
      ) : null}

      {activeUser === 'useradmin' || activeUser === 'userexpert' ? (
        <>
          <div style={{ padding: '16px 12px 6px', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.62 }}>
            Website Content
          </div>
          <a
            className="nav__link"
            href="/admin/collections/website-content"
            style={{ textDecoration: 'none' }}
          >
            <span className="nav__link-label">Manage Website Content</span>
          </a>
        </>
      ) : null}
    </div>
  )
}
