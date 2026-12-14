import test from 'node:test'
import assert from 'node:assert/strict'
import { getNextSortState, normalizeMongoDate, sortAheadTerraUsers } from '../lib/sortAheadTerraUsers.js'

const users = [
  { id: '1', name: 'Zoe', email: 'zoe@example.com', role: 'buyer', status: undefined },
  { id: '2', name: 'Ana', email: 'ana@example.com', role: 'useradmin', status: 'Not available' },
  { id: '3', name: '', email: 'mila@example.com', role: 'userexpert', status: 'Not available' },
]

test('Mongo ISO timestamps normalize and missing createdAt stays missing', () => {
  assert.equal(normalizeMongoDate('2026-12-14T16:56:40.282Z'), '2026-12-14T16:56:40.282Z')
  assert.equal(normalizeMongoDate({ $date: '2026-12-14T16:56:40.282Z' }), '2026-12-14T16:56:40.282Z')
  assert.equal(normalizeMongoDate(null), null)
})

test('name sorts ascending with missing values safely', () => {
  assert.deepEqual(sortAheadTerraUsers(users, 'name', 'asc').map((user) => user.id), ['3', '2', '1'])
})

test('email sorts descending and status sorting uses the displayed fallback', () => {
  assert.deepEqual(sortAheadTerraUsers(users, 'email', 'desc').map((user) => user.id), ['1', '3', '2'])
  assert.deepEqual(sortAheadTerraUsers(users, 'status', 'asc').map((user) => user.id), ['1', '2', '3'])
})

test('created and updated timestamps sort by actual date values', () => {
  const dated = [
    { id: 'old', name: 'Old', createdAt: '2024-01-01T10:00:00Z', updatedAt: '2024-02-01T10:00:00Z' },
    { id: 'new', name: 'New', createdAt: '2025-01-01T10:00:00Z', updatedAt: '2025-02-01T10:00:00Z' },
    { id: 'missing', name: 'Missing', createdAt: null, updatedAt: null },
  ]
  assert.deepEqual(sortAheadTerraUsers(dated, 'createdAt', 'asc').map((user) => user.id), ['old', 'new', 'missing'])
  assert.deepEqual(sortAheadTerraUsers(dated, 'updatedAt', 'desc').map((user) => user.id), ['new', 'old', 'missing'])
})

test('Updated At follows exactly asc -> desc -> default desc in three clicks', () => {
  const first = getNextSortState('updatedAt', 'desc', 0, 'updatedAt')
  const second = getNextSortState(first.column, first.direction, first.activation, 'updatedAt')
  const third = getNextSortState(second.column, second.direction, second.activation, 'updatedAt')
  assert.deepEqual(first, { column: 'updatedAt', direction: 'asc', activation: 1 })
  assert.deepEqual(second, { column: 'updatedAt', direction: 'desc', activation: 2 })
  assert.deepEqual(third, { column: 'updatedAt', direction: 'desc', activation: 0 })
})

test('Updated At descending puts latest Ratna record first and missing dates last', () => {
  const dated = [
    { id: 'ratna', name: 'Ratna', updatedAt: '2026-12-14T16:56:40.282Z' },
    { id: 'older', name: 'Older', updatedAt: '2025-10-29T17:43:38.287Z' },
    { id: 'missing', name: 'Missing', updatedAt: null },
  ]
  assert.deepEqual(sortAheadTerraUsers(dated, 'updatedAt', 'desc').map((user) => user.id), ['ratna', 'older', 'missing'])
  assert.deepEqual(sortAheadTerraUsers(dated, 'updatedAt', 'asc').map((user) => user.id), ['older', 'ratna', 'missing'])
})

test('role sorts stably and default returns original order', () => {
  assert.deepEqual(sortAheadTerraUsers(users, 'role', 'asc').map((user) => user.id), ['1', '2', '3'])
  assert.deepEqual(sortAheadTerraUsers(users, null, null).map((user) => user.id), ['1', '2', '3'])
})
