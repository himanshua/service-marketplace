'use client'

export default function AheadTerraLogout() {
  async function logout() {
    try {
      await fetch('/api/cms-auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      })
    } finally {
      window.location.assign('/admin')
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      style={{
        border: '1px solid currentColor',
        borderRadius: 8,
        background: 'transparent',
        color: 'inherit',
        cursor: 'pointer',
        fontWeight: 700,
        padding: '8px 12px',
      }}
    >
      Log out
    </button>
  )
}
