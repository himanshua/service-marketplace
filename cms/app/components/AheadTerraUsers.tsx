'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import { getNextSortState, normalizeMongoDate, sortAheadTerraUsers } from '../../lib/sortAheadTerraUsers.js'

type AheadTerraUser = {
  id: string
  _id?: string
  name: string
  email: string
  role: string
  createdAt?: string | null
  updatedAt?: string | null
  status?: string
}

const pageSize = 10

export default function AheadTerraUsers() {
  const [users, setUsers] = useState<AheadTerraUser[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string>('')
  const [selected, setSelected] = useState<AheadTerraUser | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editRole, setEditRole] = useState<AheadTerraUser['role']>('usernormal')
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [createEmail, setCreateEmail] = useState('')
  const [createPassword, setCreatePassword] = useState('')
  const [createRole, setCreateRole] = useState('usernormal')
  const [busy, setBusy] = useState(false)
  const [sortColumn, setSortColumn] = useState<'name' | 'email' | 'role' | 'status' | 'createdAt' | 'updatedAt' | null>('updatedAt')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>('desc')
  const [sortActivation, setSortActivation] = useState<0 | 1 | 2>(0)

  async function loadUsers() {
    setLoading(true)
    setError('')
    try {
      const sessionResponse = await fetch('/api/cms-auth/me', { credentials: 'same-origin', cache: 'no-store' })
      const sessionData = await sessionResponse.json().catch(() => ({}))
      if (sessionResponse.status === 401) {
        setError('Your session has expired. Please sign in again.')
        setLoading(false)
        return
      }
      if (sessionResponse.status === 403 || sessionData?.user?.role !== 'useradmin') {
        setError('Only useradmin accounts can manage AheadTerra users.')
        setLoading(false)
        return
      }

      const response = await fetch('/api/cms-auth/users', { credentials: 'same-origin', cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(response.status === 403
          ? 'Only useradmin accounts can manage AheadTerra users.'
          : data.reason === 'users_unavailable'
            ? 'The servicesdb user directory is temporarily unavailable.'
            : 'Unable to load AheadTerra users.')
      }
      const normalized = (Array.isArray(data.users) ? data.users : []).map((user: any) => ({
        ...user,
        id: String(user.id || user._id || ''),
        createdAt: normalizeMongoDate(user.createdAt),
        updatedAt: normalizeMongoDate(user.updatedAt),
      }))
      setUsers(normalized)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load AheadTerra users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadUsers() }, [])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matched = users.filter((user) => {
      const textMatch = !needle || String(user.name || '').toLowerCase().includes(needle) || String(user.email || '').toLowerCase().includes(needle)
      const matchesRole = roleFilter === 'all' || String(user.role || '') === roleFilter
      return textMatch && matchesRole
    })

    if (!sortColumn || !sortDirection) {
      return matched.map((user, index) => ({ user, index }))
        .sort((a, b) => a.index - b.index)
        .map(({ user }) => user)
    }

    return sortAheadTerraUsers(matched, sortColumn, sortDirection)
  }, [users, query, roleFilter, sortColumn, sortDirection])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  function cycleSort(column: 'name' | 'email' | 'role' | 'status' | 'createdAt' | 'updatedAt') {
    const next = getNextSortState(sortColumn, sortDirection, sortActivation, column)
    setSortColumn(next.column as 'name' | 'email' | 'role' | 'status' | 'createdAt' | 'updatedAt')
    setSortDirection(next.direction as 'asc' | 'desc')
    setSortActivation(next.activation as 0 | 1 | 2)
    setPage(1)
  }

  function sortIndicator(column: 'name' | 'email' | 'role' | 'status' | 'createdAt' | 'updatedAt') {
    if (sortColumn !== column || !sortDirection) return '↕'
    if (column === 'updatedAt' && sortActivation === 0) return '▼ default'
    return sortDirection === 'asc' ? '▲' : '▼'
  }

  function formatDate(value?: string | null) {
    if (!value) return 'Unavailable'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Unavailable'
    return date.toLocaleString()
  }

  async function logout() {
    try {
      await fetch('/api/cms-auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      })
    } finally {
      window.location.assign('/admin/login')
    }
  }

  async function openUser(user: AheadTerraUser) {
    setError('')
    setSelectedId(user.id)
    try {
      const response = await fetch(`/api/cms-auth/users/${encodeURIComponent(user.id)}`, { credentials: 'same-origin', cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.reason || 'Unable to load user details.')
      const detail = { ...data.user, id: String(data.user?._id || data.user?.id || user.id) }
      setSelected(detail)
      setEditName(detail.name || '')
      setEditEmail(detail.email || '')
      setEditRole(detail.role || 'usernormal')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load user details.')
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    if (!window.confirm('Save the permitted profile changes for this user?')) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/cms-auth/users/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, email: editEmail }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.reason || 'Unable to update user.')
      await loadUsers()
      await openUser({ ...selected, name: editName, email: editEmail })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update user.')
    } finally {
      setBusy(false)
    }
  }

  async function saveRole() {
    if (!selected) return
    if (!window.confirm(`Change this user's role to ${editRole}?`)) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/cms-auth/users/${encodeURIComponent(selected.id)}/role`, {
        method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: editRole }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.reason || 'Unable to change role.')
      await loadUsers()
      await openUser({ ...selected, role: editRole })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to change role.')
    } finally {
      setBusy(false)
    }
  }

  async function createUser(event: FormEvent) {
    event.preventDefault()
    if (!window.confirm(`Create a ${createRole} account for ${createEmail}?`)) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/cms-auth/users', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: createName, email: createEmail, password: createPassword, role: createRole }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.reason || 'Unable to create user.')
      setCreateOpen(false)
      setCreateName(''); setCreateEmail(''); setCreatePassword(''); setCreateRole('usernormal')
      await loadUsers()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to create user.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteUser() {
    if (!selected) return
    if (!window.confirm(`PERMANENT ACTION: delete ${selected.email} from servicesdb?`)) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/cms-auth/users/${encodeURIComponent(selected.id)}`, { method: 'DELETE', credentials: 'same-origin' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.reason || 'Unable to delete user.')
      setSelected(null); setSelectedId('')
      await loadUsers()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete user.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ width: '100%', maxWidth: 'none', boxSizing: 'border-box', padding: '28px 32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        <div><h1 style={{ margin: 0 }}>AheadTerra Users</h1><p style={{ color: '#64748b', margin: '6px 0 0' }}>Servicesdb account directory</p></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => window.location.assign('/admin')}>Dashboard</button>
          <button type="button" onClick={() => setCreateOpen(true)}>Create user</button>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      </div>

      {error ? <div role="alert" style={{ color: '#9a3412', marginBottom: 16 }}>{error}</div> : null}

      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <input aria-label="Search users" placeholder="Search name or email" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} style={{ flex: '1 1 260px', minWidth: 0 }} />
        <select aria-label="Filter by role" value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1) }}>
          <option value="all">All roles</option><option value="useradmin">useradmin</option><option value="userexpert">userexpert</option><option value="usernormal">usernormal</option><option value="buyer">buyer</option>
        </select>
      </div>

      {loading ? <p>Loading users…</p> : (
        <div style={{ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20, width: '100%' }}>
          <div style={{ flex: selected ? '1 1 640px' : '1 1 100%', minWidth: 0, overflowX: 'auto', WebkitOverflowScrolling: 'touch', border: '1px solid #e2e8f0', borderRadius: 12 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
              <thead>
                <tr>
                  {([
                    ['name', 'Name'],
                    ['email', 'Email'],
                    ['role', 'Role'],
                    ['status', 'Status'],
                    ['createdAt', 'Created At'],
                    ['updatedAt', 'Updated At'],
                  ] as const).map(([column, heading]) => (
                    <th key={column} scope="col" style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', padding: 0, whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => cycleSort(column)}
                        aria-sort={sortColumn === column && sortDirection ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                        style={{ width: '100%', border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', fontWeight: 700, padding: '12px 16px', textAlign: 'left' }}
                      >
                        {heading} <span aria-hidden="true" style={{ marginLeft: 6, opacity: sortColumn === column ? 1 : 0.55 }}>{sortIndicator(column)}</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{visible.map((user: AheadTerraUser) => (
                <tr key={user.id} style={{ cursor: 'pointer', background: selectedId === user.id ? '#f0fdfa' : undefined }} onClick={() => openUser(user)}>
                  <td style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px', minWidth: 150 }}>{user.name || '—'}</td>
                  <td style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px', minWidth: 220, overflowWrap: 'anywhere' }}>{user.email}</td>
                  <td style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px', minWidth: 110 }}><code>{user.role}</code></td>
                  <td style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px', minWidth: 130 }}>{user.status || 'Not available'}</td>
                  <td style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px', minWidth: 130 }}>{formatDate(user.createdAt)}</td>
                  <td style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px', minWidth: 130 }}>{formatDate(user.updatedAt)}</td>
                </tr>
              ))}{visible.length === 0 ? <tr><td colSpan={6} style={{ padding: 16, color: '#64748b' }}>No users match this view.</td></tr> : null}</tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12 }}>
              <span>{filtered.length} users</span>
              <div><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button> <span>Page {page} of {pageCount}</span> <button type="button" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button></div>
            </div>
          </div>

          {selected ? <aside style={{ flex: '1 1 300px', maxWidth: '100%', minWidth: 280, boxSizing: 'border-box', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, background: '#fff' }}>
            <h2 style={{ marginTop: 0 }}>User details</h2>
            <form onSubmit={saveProfile}>
              <label>Name<br/><input value={editName} onChange={(event) => setEditName(event.target.value)} required /></label><br/><br/>
              <label>Email<br/><input type="email" value={editEmail} onChange={(event) => setEditEmail(event.target.value)} required /></label><br/><br/>
              <button type="submit" disabled={busy}>Save profile</button>
            </form>
            <hr style={{ margin: '20px 0' }}/>
            <label>Role<br/><select value={editRole} onChange={(event) => setEditRole(event.target.value as AheadTerraUser['role'])}>
              {editRole === 'buyer' ? <option value="buyer" disabled>buyer</option> : null}<option value="usernormal">usernormal</option><option value="userexpert">userexpert</option><option value="useradmin">useradmin</option>
            </select></label><br/><br/>
            <button type="button" disabled={busy} onClick={saveRole}>Change role</button>
            <p style={{ fontSize: 12, color: '#64748b' }}>Role changes and deletion require confirmation.</p>
            <button type="button" disabled={busy} onClick={deleteUser} style={{ color: '#991b1b' }}>Delete account</button>
            <button type="button" onClick={() => { setSelected(null); setSelectedId('') }} style={{ marginLeft: 8 }}>Close</button>
          </aside> : null}
        </div>
      )}

      {createOpen ? <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', display: 'grid', placeItems: 'center', zIndex: 1000 }}>
        <form onSubmit={createUser} style={{ width: 420, maxWidth: 'calc(100vw - 32px)', background: '#fff', borderRadius: 12, padding: 24 }}>
          <h2 style={{ marginTop: 0 }}>Create servicesdb user</h2>
          <label>Name<br/><input value={createName} onChange={(event) => setCreateName(event.target.value)} required /></label><br/><br/>
          <label>Email<br/><input type="email" value={createEmail} onChange={(event) => setCreateEmail(event.target.value)} required /></label><br/><br/>
          <label>Password<br/><input type="password" autoComplete="new-password" value={createPassword} onChange={(event) => setCreatePassword(event.target.value)} required /></label><br/><br/>
          <label>Role<br/><select value={createRole} onChange={(event) => setCreateRole(event.target.value)}><option value="usernormal">usernormal</option><option value="userexpert">userexpert</option><option value="useradmin">useradmin</option></select></label><br/><br/>
          <button type="submit" disabled={busy}>Create user</button>
          <button type="button" disabled={busy} onClick={() => setCreateOpen(false)} style={{ marginLeft: 8 }}>Cancel</button>
        </form>
      </div> : null}
    </main>
  )
}
