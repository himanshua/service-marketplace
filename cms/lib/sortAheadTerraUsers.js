export function getNextSortState(currentColumn, currentDirection, activation, clickedColumn) {
  if (currentColumn !== clickedColumn || activation === 0) {
    return { column: clickedColumn, direction: 'asc', activation: 1 }
  }
  if (activation === 1) {
    return { column: clickedColumn, direction: 'desc', activation: 2 }
  }
  return { column: 'updatedAt', direction: 'desc', activation: 0 }
}

export function normalizeMongoDate(value) {
  if (!value) return null
  if (typeof value === 'string') return value
  if (value instanceof Date) {
    const time = value.getTime()
    return Number.isNaN(time) ? null : value.toISOString()
  }
  if (typeof value === 'object' && typeof value.$date === 'string') return value.$date
  if (typeof value === 'object' && typeof value.$date === 'object' && typeof value.$date.$numberLong === 'string') {
    const milliseconds = Number(value.$date.$numberLong)
    return Number.isFinite(milliseconds) ? new Date(milliseconds).toISOString() : null
  }
  return null
}

export function sortAheadTerraUsers(users, column, direction) {
  if (!column || !direction) return [...users]

  return users.map((user, index) => ({ user, index })).sort((a, b) => {
    if (column === 'createdAt' || column === 'updatedAt') {
      const aTime = a.user[column] ? new Date(a.user[column]).getTime() : Number.NaN
      const bTime = b.user[column] ? new Date(b.user[column]).getTime() : Number.NaN
      if (Number.isNaN(aTime) && Number.isNaN(bTime)) return a.index - b.index
      if (Number.isNaN(aTime)) return 1
      if (Number.isNaN(bTime)) return -1
      if (aTime !== bTime) return direction === 'asc' ? aTime - bTime : bTime - aTime
      return a.index - b.index
    }

    const aValue = column === 'status'
      ? String(a.user.status || 'Not available').trim()
      : String(a.user[column] || '').trim()
    const bValue = column === 'status'
      ? String(b.user.status || 'Not available').trim()
      : String(b.user[column] || '').trim()
    const compared = aValue.localeCompare(bValue, undefined, { sensitivity: 'base', numeric: true })
    if (compared !== 0) return direction === 'asc' ? compared : -compared
    return a.index - b.index
  }).map(({ user }) => user)
}
