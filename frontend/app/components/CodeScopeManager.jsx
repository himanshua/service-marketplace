"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { APPROVED_CODE_COMPONENTS, CODE_SCOPES, codeScopeConfiguration, codeScopeIdentity, effectiveCodeConfiguration } from "../../lib/codeScopes"
import { emptyCodeDrafts, validateCodeDrafts } from "../../lib/codeDrafts"

const LABELS = { global: "Global", site: "Site", page: "Page", component: "Component" }

export default function CodeScopeManager({ identity, session, token }) {
  const [scope, setScope] = useState("page")
  const [componentKey, setComponentKey] = useState("hero")
  const [entries, setEntries] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const effective = useMemo(() => effectiveCodeConfiguration(entries), [entries])
  const selectedIdentity = useMemo(() => codeScopeIdentity(identity, scope, componentKey), [identity, scope, componentKey])
  const selected = entries[scope] || codeScopeConfiguration(identity, scope, componentKey, emptyCodeDrafts())

  const loadEntry = useCallback(async (name) => {
    const target = codeScopeIdentity(identity, name, componentKey)
    if (!target) return null
    const response = await fetch(`/api/website-content/drafts?siteKey=${encodeURIComponent(target.siteKey)}&pageKey=${encodeURIComponent(target.pageKey)}`, {
      headers: { Authorization: `Bearer ${token()}` },
      cache: "no-store",
    }).catch(() => null)
    const payload = await response?.json?.().catch(() => null)
    if (!response?.ok || !Array.isArray(payload?.result?.docs)) throw new Error(payload?.message || "Unable to load code scope configuration.")
    const doc = payload.result.docs.find((entry) => entry.sectionKey === target.sectionKey)
    const own = doc?.drafts?.find((draft) => String(draft.ownerId) === String(session?.user?.id))
    const published = doc?.published
    const snapshot = own?.snapshot || published || null
    const config = snapshot?.codeConfiguration || codeScopeConfiguration(identity, name, componentKey, emptyCodeDrafts())
    return {
      ...config,
      override: Boolean(snapshot?.codeConfiguration?.override),
      _published: published,
      _draft: own || null,
      _versions: doc?.versions || [],
    }
  }, [componentKey, identity, session?.user?.id, token])

  const reload = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const values = await Promise.all(CODE_SCOPES.map(async (name) => [name, await loadEntry(name)]))
      setEntries(Object.fromEntries(values.filter(([, value]) => value)))
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }, [loadEntry])

  useEffect(() => { reload() }, [reload])

  const updateSelected = (drafts, override = selected.override) => {
    const next = codeScopeConfiguration(identity, scope, componentKey, drafts)
    setEntries((current) => ({
      ...current,
      [scope]: { ...selected, ...next, override },
    }))
  }

  const save = async ({ publish = false, remove = false } = {}) => {
    if (!selectedIdentity || session?.role !== "useradmin") return
    setSaving(true)
    setMessage("")
    setError("")
    const current = entries[scope] || selected
    const configuration = { ...codeScopeConfiguration(identity, scope, componentKey, current.drafts), override: remove ? false : true }
    const own = current._draft
    const published = current._published
    const snapshot = {
      siteKey: selectedIdentity.siteKey,
      pageKey: selectedIdentity.pageKey,
      sectionKey: selectedIdentity.sectionKey,
      status: "published",
      visible: false,
      sortOrder: 0,
      items: [],
      blocks: [],
      codeConfiguration: configuration,
    }
    if (published?.id) snapshot.id = published.id
    const response = await fetch("/api/website-content/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({
        action: "save",
        identity: selectedIdentity,
        snapshot,
        expectedPublished: published || null,
        revision: own?.revision ?? null,
      }),
    }).catch(() => null)
    const payload = await response?.json?.().catch(() => null)
    if (!response?.ok || !payload?.result) {
      setError(payload?.message || "Unable to save this scope configuration.")
      setSaving(false)
      return
    }
    if (publish) {
      const publishResponse = await fetch("/api/website-content/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ action: "publish", identity: selectedIdentity, revision: payload.result.revision }),
      }).catch(() => null)
      const publishPayload = await publishResponse?.json?.().catch(() => null)
      if (!publishResponse?.ok) {
        setError(publishPayload?.message || "Unable to publish this scope configuration.")
        setSaving(false)
        return
      }
    }
    await reload()
    setMessage(publish ? `${LABELS[scope]} configuration published. It remains inactive until a reviewed activation pipeline is used.` : `${LABELS[scope]} private draft saved.`)
    setSaving(false)
  }

  const rollback = async (version) => {
    if (!selected?._published || session?.role !== "useradmin" || !window.confirm(`Restore ${scope} version ${version}?`)) return
    setSaving(true)
    const response = await fetch("/api/website-content/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ action: "rollback", identity: selectedIdentity, version, expectedPublished: selected._published }),
    }).catch(() => null)
    const payload = await response?.json?.().catch(() => null)
    if (!response?.ok) setError(payload?.message || "Unable to restore this code scope version.")
    await reload()
    setSaving(false)
  }

  const validationScope = `code-${scope}-${scope === "component" ? componentKey : selectedIdentity?.sectionKey || ""}`
  const validation = validateCodeDrafts(selected.drafts || emptyCodeDrafts(), validationScope)
  return <section className="universal-code-scope-manager" aria-label="Code scope inheritance manager">
    <div className="universal-code-scope-head">
      <strong>Centralized scope management</strong>
      <span>Global → Site → Page → Component. CSS concatenates in that order; HTML, JavaScript and React/JSX use the nearest override. All formats remain inert.</span>
    </div>
    <label>Scope<select value={scope} onChange={(event) => setScope(event.target.value)}>{CODE_SCOPES.map((name) => <option key={name} value={name}>{LABELS[name]}</option>)}</select></label>
    {scope === "component" ? <label>Approved component<select value={componentKey} onChange={(event) => setComponentKey(event.target.value)}>{APPROVED_CODE_COMPONENTS.map((key) => <option key={key} value={key}>{key}</option>)}</select></label> : null}
    {loading ? <p role="status">Loading scope history...</p> : <>
      <div className="universal-code-scope-inheritance">
        {CODE_SCOPES.map((name) => {
          const entry = entries[name]
          return <span key={name} className={entry?.override ? "active" : ""}>{LABELS[name]}: {entry?.override ? "local override" : "inherited"}</span>
        })}
      </div>
      <label>Scoped CSS<textarea rows={8} spellCheck={false} value={selected.drafts?.css || ""} onChange={(event) => updateSelected({ ...(selected.drafts || emptyCodeDrafts()), css: event.target.value })} /></label>
      <label>Approved HTML draft<textarea rows={5} spellCheck={false} value={selected.drafts?.html || ""} onChange={(event) => updateSelected({ ...(selected.drafts || emptyCodeDrafts()), html: event.target.value })} /></label>
      <label>JavaScript draft<textarea rows={5} spellCheck={false} value={selected.drafts?.javascript || ""} onChange={(event) => updateSelected({ ...(selected.drafts || emptyCodeDrafts()), javascript: event.target.value })} /></label>
      <label>React / JSX draft<textarea rows={5} spellCheck={false} value={selected.drafts?.react || ""} onChange={(event) => updateSelected({ ...(selected.drafts || emptyCodeDrafts()), react: event.target.value })} /></label>
      <div className="universal-code-effective">
        <strong>Effective configuration</strong>
        <small>Inherited from: {effective.inheritedFrom.length ? effective.inheritedFrom.map((value) => LABELS[value]).join(" → ") : "none"}</small>
        <pre>{JSON.stringify(effective, null, 2)}</pre>
      </div>
      <div className="universal-cms-item-image-actions">
        <button type="button" disabled={saving || validation.errors.length > 0} onClick={() => save()}>Save Private Scope Draft</button>
        <button type="button" disabled={saving || validation.errors.length > 0} onClick={() => save({ publish: true })}>Publish Scope Configuration</button>
        <button type="button" disabled={saving || !selected.override} onClick={() => save({ publish: true, remove: true })}>Remove Override</button>
      </div>
      {selected._versions?.length ? <div className="universal-cms-revisions">{selected._versions.slice(0, 5).map((version) => <button key={version.version} type="button" disabled={saving} onClick={() => rollback(version.version)}>Restore version {version.version} · {version.createdByEmail || version.actorEmail || "admin"} · {version.createdAt ? new Date(version.createdAt).toLocaleString() : ""}</button>)}</div> : null}
    </>}
    {validation.errors.length ? <p className="universal-cms-error">{validation.errors.join(" ")}</p> : null}
    {error ? <p className="universal-cms-error">{error}</p> : null}
    {message ? <p className="universal-cms-success">{message}</p> : null}
  </section>
}
