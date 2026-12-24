export function normalizePreferredVoices(value) {
  const source = value && typeof value === 'object' ? value : {}
  const cleanSlot = (slot) => (
    slot && typeof slot === 'object' && slot.provider && slot.model && slot.voiceId
      ? slot
      : null
  )
  return {
    hindi: cleanSlot(source.hindi),
    english: cleanSlot(source.english),
    hinglish: cleanSlot(source.hinglish),
  }
}

export function listCatalogProviders(catalog) {
  const providers = Array.isArray(catalog?.providers) ? catalog.providers : []
  return providers
    .filter((provider) => provider && typeof provider === 'object' && provider.id)
    .map((provider) => ({
      ...provider,
      configured: Boolean(provider.configured),
      disabledReason: provider.configured ? '' : `${provider.displayName || provider.id} is not configured on the CMS server.`,
    }))
}

export function filterCatalogModels(catalog, providerId = 'all') {
  const providers = Array.isArray(catalog?.providers) ? catalog.providers : []
  const list = providers
    .filter((provider) => provider && typeof provider === 'object' && (providerId === 'all' || provider.id === providerId))
    .flatMap((provider) => (Array.isArray(provider.models) ? provider.models : []).map((model) => ({
      ...model,
      provider: provider.id,
    })))
  const seen = new Set()
  return list.filter((model) => {
    const key = `${model.provider}:${model.id}`
    if (!model?.id || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function filterCatalogVoices(catalog, { languageKind = 'hindi', genderFilter = 'all', providerFilter = 'all', modelFilter = 'all' } = {}) {
  const providers = Array.isArray(catalog?.providers) ? catalog.providers : []
  const items = providers
    .filter((provider) => provider && typeof provider === 'object')
    .flatMap((provider) =>
      (Array.isArray(provider.voices) ? provider.voices : [])
        .filter((voice) => voice && typeof voice === 'object' && voice.provider && voice.model && voice.voiceId)
        .map((voice) => ({
          ...voice,
          providerDisplayName: provider.displayName || voice.provider,
          providerConfigured: Boolean(provider.configured),
          key: `${voice.provider}:${voice.model}:${voice.voiceId}:${voice.languageKind || ''}`,
        })),
    )

  return items.filter((voice) => {
    if (voice.languageKind !== languageKind) return false
    if (genderFilter !== 'all' && voice.gender !== genderFilter) return false
    if (providerFilter !== 'all' && voice.provider !== providerFilter) return false
    if (modelFilter !== 'all' && voice.model !== modelFilter) return false
    return true
  })
}

export function resolveSelectedVoice(filteredVoices, selectedKey, savedPreference = null) {
  const list = Array.isArray(filteredVoices) ? filteredVoices : []
  if (selectedKey) {
    const byKey = list.find((item) => item?.key === selectedKey)
    if (byKey) return byKey
  }
  if (savedPreference?.provider && savedPreference?.model && savedPreference?.voiceId) {
    const bySaved = list.find((item) => (
      item?.provider === savedPreference.provider
      && item?.model === savedPreference.model
      && item?.voiceId === savedPreference.voiceId
      && item?.languageKind === savedPreference.languageKind
    ))
    if (bySaved) return bySaved
  }
  return list[0] || null
}
