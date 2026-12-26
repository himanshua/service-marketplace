export async function ensureMediaReconciliationLockIndex(collection) {
  if (!collection || typeof collection.indexes !== 'function' || typeof collection.createIndex !== 'function') {
    throw new Error('MongoDB collection with index APIs is required.')
  }
  const duplicates = await collection.aggregate([
    { $match: { lockKey: { $type: 'string' } } },
    { $group: { _id: '$lockKey', ids: { $push: '$_id' }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 10 },
  ]).toArray()
  if (duplicates.length) {
    throw Object.assign(
      new Error(
        `Cannot create unique lockKey_1: found ${duplicates.length} duplicate lockKey group(s): `
        + duplicates.map((item) => `${String(item._id)} (${item.count})`).join(', '),
      ),
      { code: 'media_lock_duplicate_records', duplicates },
    )
  }
  const indexes = await collection.indexes().catch((error) => {
    if (error?.codeName === 'NamespaceNotFound' || /namespace not found/i.test(String(error?.message))) return []
    throw error
  })
  const named = indexes.find((index) => index?.name === 'lockKey_1')
  if (named && named.unique !== true) {
    throw Object.assign(
      new Error('MongoDB index verification failed: lockKey_1 exists but is not unique.'),
      { code: 'media_lock_index_not_unique' },
    )
  }
  const enforced = named?.unique === true ? named : null
  let created = false
  if (!enforced) {
    await collection.createIndex({ lockKey: 1 }, { unique: true, name: 'lockKey_1' })
    created = true
  }

  const verifiedIndexes = await collection.indexes()
  const verified = verifiedIndexes.find((index) => index?.name === 'lockKey_1')
  if (!verified) {
    throw Object.assign(
      new Error('MongoDB index verification failed: lockKey_1 is missing after index preparation.'),
      { code: 'media_lock_index_missing_after_prepare' },
    )
  }
  if (verified.unique !== true) {
    throw Object.assign(
      new Error('MongoDB index verification failed: lockKey_1 exists but is not unique.'),
      { code: 'media_lock_index_not_unique' },
    )
  }
  return { created, name: 'lockKey_1' }
}
