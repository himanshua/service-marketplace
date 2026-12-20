"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { applyRealtyDirectRecord, captureRealtyDirectValues, getRealtyDirectNodes, sanitizeDirectText, updateRealtyDirectSnapshot, isRealtyDirectIdentity, REALTY_DIRECT_CONTRACT_KEY, REALTY_DIRECT_SECTION_KEYS } from "../../lib/realtyDirectEditing"
import { buildMediaAltText, uploadPublicMedia, validatePublicMediaImageSize } from "../../lib/mediaUpload"
import { serializeRepeatableItemImages } from "../../lib/repeatableItemImage"
import { getBrowserAheadTerraJwt } from "../../lib/cmsEndpoints"
import { captureGenericPageValues, updateGenericDirectSnapshot } from "../../lib/pageVisualContent"

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function labelForNode(node) {
  return node.editorLabel || (node.kind === 'image' ? 'PublicMedia image' : node.kind === 'link' ? 'Link label' : 'Editable text')
}

export default function useRealtyInlineEditing({
  enabled,
  editorReady,
  identity,
  session,
  records,
  workflow,
  media,
  visualValues,
  onRecordChange,
  onDraftSaved,
  onRecordDiscarded,
}) {
  const [toolbar, setToolbar] = useState(null)
  const [saveStatus, setSaveStatus] = useState("Saved")
  const [saveError, setSaveError] = useState("")
  const recordsRef = useRef(records)
  const workflowRef = useRef(workflow)
  const timers = useRef(new Map())
  const saveChains = useRef(new Map())
  const changedSections = useRef(new Set())
  const fileInputRef = useRef(null)
  const selectedNodeRef = useRef(null)

  recordsRef.current = records
  workflowRef.current = workflow

  const directIdentity = isRealtyDirectIdentity(identity)
  const genericNodes = useMemo(() => Object.entries(visualValues || {}).flatMap(([sectionKey, value]) =>
    (value?.visualNodes || []).map((node) => ({
        ...node,
        sectionKey,
        bindingKey: node.bindingKey || node.explicitKey || node.label,
        lockedHref: node.kind === 'link' ? (node.lockedHref || node.linkHref || true) : node.lockedHref,
      }))
  ), [visualValues])
  const canEdit = enabled
    && session?.role === "useradmin"
    && (directIdentity || genericNodes.length > 0)

  const saveSection = useCallback(async (sectionKey) => {
    const previous = saveChains.current.get(sectionKey) || Promise.resolve()
    const next = previous.catch(() => {}).then(async () => {
      const snapshot = recordsRef.current?.[sectionKey]
      const sectionWorkflow = workflowRef.current?.[sectionKey] || { published: null, drafts: [] }
      const ownDraft = sectionWorkflow.drafts?.find((draft) => String(draft.ownerId) === String(session?.user?.id))
      if (!snapshot) return
      setSaveStatus("Saving")
      setSaveError("")
      const body = clone(snapshot)
      const directValues = directIdentity ? captureRealtyDirectValues(document, identity) : {}
      if (directIdentity && sectionKey === 'page-visual-1' && directValues[sectionKey]?.visualNodes) {
        body.visualContract = {
          ...(body.visualContract || {}),
          directEditingContractKey: REALTY_DIRECT_CONTRACT_KEY,
        }
      }
      body.items = serializeRepeatableItemImages(body.items)
      const response = await fetch("/api/website-content/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getBrowserAheadTerraJwt()}` },
        body: JSON.stringify({
          action: "save",
          identity: { siteKey: identity?.siteKey, pageKey: identity?.pageKey, sectionKey },
          snapshot: body,
          expectedPublished: sectionWorkflow.published || null,
          revision: ownDraft?.revision ?? null,
        }),
      }).catch(() => null)
      const payload = await response?.json?.().catch(() => null)
      if (!response?.ok || !payload?.ok || !payload.result) {
        setSaveStatus("Save Failed")
        setSaveError(payload?.message || "The private draft could not be saved. Your page edits remain in this tab.")
        throw new Error(payload?.message || "Unable to save private draft.")
      }
      const savedDraft = payload.result
      workflowRef.current = {
        ...workflowRef.current,
        [sectionKey]: {
          ...sectionWorkflow,
          drafts: [
            ...(sectionWorkflow.drafts || []).filter((draft) => String(draft.ownerId) !== String(session?.user?.id)),
            savedDraft,
          ],
          ownDraftId: savedDraft.id,
        },
      }
      changedSections.current.delete(sectionKey)
      setSaveStatus("Saved")
      onDraftSaved?.(sectionKey, savedDraft)
    })
    saveChains.current.set(sectionKey, next)
    return next
  }, [directIdentity, identity, onDraftSaved, session?.user?.id])

  const scheduleSave = useCallback((sectionKey) => {
    changedSections.current.add(sectionKey)
    setSaveStatus("Unsaved")
    setSaveError("")
    const existing = timers.current.get(sectionKey)
    if (existing) clearTimeout(existing)
    const timer = setTimeout(() => {
      timers.current.delete(sectionKey)
      saveSection(sectionKey).catch(() => {})
    }, 850)
    timers.current.set(sectionKey, timer)
  }, [saveSection])

  const positionToolbar = useCallback((element, node) => {
    if (!element) return setToolbar(null)
    const rect = element.getBoundingClientRect()
    setToolbar({
      bindingKey: node.bindingKey,
      sectionKey: node.sectionKey,
      label: labelForNode(node),
      value: sanitizeDirectText(node.textTarget?.textContent ?? node.target?.nodeValue ?? node.text ?? element.textContent),
      lockedHref: node.lockedHref,
      kind: node.kind,
      left: Math.max(10, Math.min(window.innerWidth - 330, rect.left + window.scrollX)),
      top: Math.max(10, rect.top + window.scrollY - 42),
    })
    selectedNodeRef.current = node
  }, [])

  const changeNode = useCallback((node, value, imageId = null) => {
    const snapshot = recordsRef.current?.[node.sectionKey]
    if (!snapshot) return
    const next = directIdentity
      ? updateRealtyDirectSnapshot(snapshot, node, value, imageId)
      : updateGenericDirectSnapshot(snapshot, node, value, imageId)
    recordsRef.current = { ...recordsRef.current, [node.sectionKey]: next }
    onRecordChange?.(node.sectionKey, next)
    scheduleSave(node.sectionKey)
  }, [directIdentity, onRecordChange, scheduleSave])

  const editSelectedValue = useCallback((value) => {
    const node = selectedNodeRef.current
    if (!node || node.kind === 'image') return
    const element = node.textTarget || (node.target?.nodeType === 1 ? node.target : document.querySelector(node.selector))
      || node.element
    const nextValue = String(value || '')
    if (node.target?.nodeType === 3 && !node.textTarget) node.target.nodeValue = nextValue
    else if (element) element.textContent = nextValue
    setToolbar((current) => current ? { ...current, value: nextValue } : current)
    changeNode(node, nextValue)
  }, [changeNode])

  const editSelectedImage = useCallback((imageId, imageUrl = '') => {
    const node = selectedNodeRef.current
    if (!node || node.kind !== 'image' || !imageId) return
    changeNode(node, node.text || '', imageId)
    const element = directIdentity ? document.querySelector(node.selector) : node.element || node.target
    if (element && imageUrl) element.setAttribute('src', imageUrl)
  }, [changeNode, directIdentity])

  useEffect(() => {
    if (!canEdit || !editorReady) return undefined
    let cleanups = []
    const bindNodes = () => {
      cleanups.forEach((cleanup) => cleanup())
      cleanups = []
      const freshNodes = Object.values(captureGenericPageValues(document)).flatMap((section) => section?.visualNodes || [])
      const freshByKey = new Map(freshNodes.map((node) => [
        node.bindingKey || node.explicitKey || node.label,
        node,
      ]))
      const freshByShape = new Map()
      for (const node of freshNodes) {
        const key = `${node.kind}:${node.shapeFingerprint || ''}`
        freshByShape.set(key, [...(freshByShape.get(key) || []), node])
      }
      const nodes = directIdentity ? getRealtyDirectNodes(identity) : genericNodes.map((node) => {
        const shapeKey = `${node.kind}:${node.shapeFingerprint || ''}`
        const fresh = freshByKey.get(node.bindingKey || node.explicitKey || node.label)
          || freshByShape.get(shapeKey)?.shift()
        return fresh ? { ...node, target: fresh.target, textTarget: fresh.textTarget, element: fresh.element } : node
      })
      for (const node of nodes) {
        const element = directIdentity ? document.querySelector(node.selector) : node.element || node.target?.parentElement
        if (!element) continue
        element.dataset.atInlineKey = node.bindingKey
        if (directIdentity && node.kind !== 'image') {
          element.contentEditable = 'plaintext-only'
          element.spellcheck = true
          element.classList.add('aheadterra-inline-editable')
        } else {
          element.classList.add('aheadterra-inline-image')
        }
        const onFocus = () => positionToolbar(element, node)
        const onClick = (event) => {
          positionToolbar(element, node)
          if (node.kind === 'link' || node.kind === 'image') event.preventDefault()
        }
        const onInput = () => {
          const value = sanitizeDirectText(element.textContent)
          if (value !== element.textContent) element.textContent = value
          changeNode(node, value)
          positionToolbar(element, node)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Enter') event.preventDefault()
          if (event.key === 'Escape') {
            element.blur()
            setToolbar(null)
          }
        }
        const onPaste = (event) => {
          event.preventDefault()
          const text = sanitizeDirectText(event.clipboardData?.getData('text/plain') || '')
          const selection = window.getSelection()
          if (!selection?.rangeCount) return
          const range = selection.getRangeAt(0)
          range.deleteContents()
          const textNode = document.createTextNode(text)
          range.insertNode(textNode)
          range.setStartAfter(textNode)
          range.collapse(true)
          selection.removeAllRanges()
          selection.addRange(range)
          changeNode(node, element.textContent)
        }
        const onDrop = (event) => event.preventDefault()
        element.addEventListener('focus', onFocus)
        element.addEventListener('click', onClick)
        if (directIdentity && node.kind !== 'image') {
          element.addEventListener('input', onInput)
          element.addEventListener('keydown', onKeyDown)
          element.addEventListener('paste', onPaste)
          element.addEventListener('drop', onDrop)
        }
        cleanups.push(() => {
          element.removeEventListener('focus', onFocus)
          element.removeEventListener('click', onClick)
          element.removeEventListener('input', onInput)
          element.removeEventListener('keydown', onKeyDown)
          element.removeEventListener('paste', onPaste)
          element.removeEventListener('drop', onDrop)
          if (directIdentity && node.kind !== 'image') element.removeAttribute('contenteditable')
          element.classList.remove('aheadterra-inline-editable', 'aheadterra-inline-image')
        })
      }
    }
    bindNodes()
    let rebindTimer = null
    const observer = typeof MutationObserver === 'function' && document.querySelector('main')
      ? new MutationObserver(() => {
          clearTimeout(rebindTimer)
          rebindTimer = setTimeout(bindNodes, 50)
        })
      : null
    observer?.observe(document.querySelector('main'), { childList: true, subtree: true })
    return () => {
      observer?.disconnect()
      clearTimeout(rebindTimer)
      cleanups.forEach((cleanup) => cleanup())
      for (const timer of timers.current.values()) clearTimeout(timer)
      timers.current.clear()
    }
  }, [canEdit, changeNode, directIdentity, editorReady, genericNodes, identity, media, positionToolbar])

  const chooseImage = useCallback(() => {
    if (selectedNodeRef.current?.kind === 'image') fileInputRef.current?.click()
  }, [])

  const uploadImage = useCallback(async (event) => {
    const file = event.target.files?.[0]
    const node = selectedNodeRef.current
    event.target.value = ''
    if (!file || node?.kind !== 'image') return
    try {
      validatePublicMediaImageSize(file)
      setSaveStatus("Saving")
      const result = await uploadPublicMedia({
        file,
        token: getBrowserAheadTerraJwt(),
        altText: buildMediaAltText({ filename: file.name }),
        siteKey: identity?.siteKey,
      })
      if (!result?.ok || !result.doc) throw new Error(result?.error || 'Unable to upload the replacement image.')
      const mediaItem = result.doc
      changeNode(node, '', mediaItem.id)
      const element = directIdentity ? document.querySelector(node.selector) : node.element || node.target?.parentElement
      if (element && mediaItem.url) element.setAttribute('src', mediaItem.url)
    } catch (error) {
      setSaveStatus("Save Failed")
      setSaveError(error?.message || 'Unable to upload the replacement image.')
    }
  }, [changeNode, directIdentity, identity?.siteKey])

  const discard = useCallback(async () => {
    const results = []
    const sectionKeys = directIdentity
      ? REALTY_DIRECT_SECTION_KEYS
      : [...new Set(genericNodes.map((node) => node.sectionKey))]
    for (const sectionKey of sectionKeys) {
      const section = workflowRef.current?.[sectionKey]
      const ownDraft = section?.drafts?.find((draft) => String(draft.ownerId) === String(session?.user?.id))
      if (!ownDraft) continue
      const response = await fetch("/api/website-content/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getBrowserAheadTerraJwt()}` },
        body: JSON.stringify({
          action: "discard",
          identity: { siteKey: identity?.siteKey, pageKey: identity?.pageKey, sectionKey },
          draftId: ownDraft.id,
          revision: ownDraft.revision,
        }),
      }).catch(() => null)
      if (response?.ok) {
        changedSections.current.delete(sectionKey)
        results.push(sectionKey)
      }
    }
    for (const sectionKey of results) onRecordDiscarded?.(sectionKey)
    setSaveStatus(results.length ? "Saved" : "Unsaved")
    setToolbar(null)
  }, [directIdentity, genericNodes, identity, onRecordDiscarded, session?.user?.id])

  return {
    active: canEdit,
    toolbar,
    saveStatus,
    saveError,
    editSelectedValue,
    editSelectedImage,
    fileInputRef,
    chooseImage,
    uploadImage,
    discard,
  }
}
