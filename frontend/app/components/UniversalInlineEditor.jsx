"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname, useRouter } from "next/navigation"
import { emptyEditingRecord, getPageEditingCapability, getPageSectionDefinitions, isGenericVisualSection, printingServicesRowId, resolveEditingIdentity, withGenericVisualSections } from "../../lib/pageEditingRegistry"
import { addMediaCacheBust, findRepeatableItemMedia, normalizePublicMediaUrl, resolveRepeatableItemImageId, resolveRepeatableItemImageUrl, serializeRepeatableItemImages } from "../../lib/repeatableItemImage"
import { buildMediaAltText, normalizeEditorError, uploadPublicMedia, validatePublicMediaImageSize } from "../../lib/mediaUpload"
import { getBrowserAheadTerraJwt } from "../../lib/cmsEndpoints"
import { watchEditorSession } from "../../lib/editorAuth"
import { captureEditablePageValues, capturePageInventory, genericVisualReady, inventoryClassification, inventoryExplanation, inventoryFieldSources, printingCoverageCardsReady, printingServicePointsReady, rememberCodePageValues, safePrintingLinkHref, PRINTING_COVERAGE_CARDS, PRINTING_DETAIL_TEXT, PRINTING_PAGE_LINKS, PRINTING_SERVICE_POINTS, PRINTING_SHOP_IMAGES, seedLegacyPageValues } from "../../lib/pageVisualContent"
import { isPreviewReadyMessage } from "../../lib/cmsPreviewHandshake"
import { VISUAL_CONTRACT_VERSION, visualContractRecord } from "../../lib/pageVisualContract"
import { overlayToVisualRecord, parseSourceOverlay, serializeSourceOverlay, sourceOverlayFromVisualRecord, sourceOverlayPreviewDocument, validateSourceOverlayAgainstVisual } from "../../lib/sourceOverlay"
import { products as printProducts } from "../print/printData"
import PrintProductDraftEditor from "../print/PrintProductDraftEditor"
import { getSourceModeContract } from "../../lib/sourceModeContracts"
import useRealtyInlineEditing from "./useRealtyInlineEditing"
import { applyRealtyDirectRecord, getRealtyDirectNode, isRealtyDirectIdentity, REALTY_DIRECT_SECTION_KEYS, updateRealtyDirectSnapshot } from "../../lib/realtyDirectEditing"
import { emptyCodeDrafts, validateCodeDrafts } from "../../lib/codeDrafts"
import ReusableBlocksEditor from "./ReusableBlocksEditor"
import CodeScopeManager from "./CodeScopeManager"
import PageAiAssistant from "./PageAiAssistant"
import { recordPatchForAiProposal } from "../../lib/pageAiDraft"

function clone(value) { return JSON.parse(JSON.stringify(value)) }

function highlightedSource(source) {
  return String(source || '').split(/(<[^>]+>)/g).map((part, index) => (
    part.startsWith('<')
      ? <span className={`universal-cms-code-tag ${part.includes('data-cms-readonly="true"') ? "universal-cms-code-readonly" : ""}`} key={index}>{part}</span>
      : <span key={index}>{part}</span>
  ))
}

function buildEditorState(docs, identity, sections, ownerId, pageValues) {
  const records = {}
  const workflow = {}
  for (const [sectionKey] of sections) {
    const entry = docs.find((doc) => doc.sectionKey === sectionKey)
    const drafts = entry?.drafts || []
    const ownDraft = drafts.find((draft) => String(draft.ownerId) === String(ownerId))
    const published = entry?.published || null
    records[sectionKey] = seedLegacyPageValues({
      ...emptyEditingRecord({ siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey }),
      ...(ownDraft?.snapshot || published || {}),
    }, published, ownDraft, pageValues?.[sectionKey])
    if (records[sectionKey]?.visualContractVersion === 1 && pageValues?.[sectionKey]) {
      pageValues[sectionKey] = {
        ...pageValues[sectionKey],
        items: records[sectionKey].items,
      }
    }
    workflow[sectionKey] = {
      published,
      drafts,
      ownDraftId: ownDraft?.id || null,
      versions: entry?.versions || [],
      legacyRevisions: entry?.legacyRevisions || [],
      legacyDraft: entry?.legacyDraft || null,
      visualContractConflicts: records[sectionKey]?._visualContractConflicts || [],
    }
  }
  return { records, workflow }
}

export default function UniversalInlineEditor() {
  const pathname = usePathname()
  const router = useRouter()
  const [editorSession, setEditorSession] = useState(null)
  const [identity, setIdentity] = useState(null)
  const [sections, setSections] = useState([])
  const [activeKey, setActiveKey] = useState("")
  const [records, setRecords] = useState({})
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [media, setMedia] = useState([])
  const [workflow, setWorkflow] = useState({})
  const [mediaCardErrors, setMediaCardErrors] = useState({})
  const [editing, setEditing] = useState(false)
  const [editorReady, setEditorReady] = useState(false)
  const [panelMinimized, setPanelMinimized] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [previewWidth, setPreviewWidth] = useState("desktop")
  const [richContentText, setRichContentText] = useState("")
  const [pricingText, setPricingText] = useState("")
  const [uploading, setUploading] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [itemMediaPickerIndex, setItemMediaPickerIndex] = useState(null)
  const [detailImageFallback, setDetailImageFallback] = useState("")
  const [detailImageError, setDetailImageError] = useState(false)
  const [pageAvailable, setPageAvailable] = useState(false)
  const [pageInventory, setPageInventory] = useState([])
  const [inventoryOpen, setInventoryOpen] = useState(false)
  const [editorMode, setEditorMode] = useState("visual")
  const [sourceText, setSourceText] = useState("")
  const [sourceError, setSourceError] = useState("")
  const [sourceValid, setSourceValid] = useState(false)
  const [codeDrawerOpen, setCodeDrawerOpen] = useState(false)
  const [codeFormat, setCodeFormat] = useState("html")
  const [previewNonce, setPreviewNonce] = useState("")
  const [pageAiOpen, setPageAiOpen] = useState(false)
  const [pageAiContext, setPageAiContext] = useState(null)
  const pageValues = useRef({})
  const previewIframeRef = useRef(null)
  const initialSnapshot = useRef("")
  const editorLoad = useRef(0)

  const token = () => getBrowserAheadTerraJwt()

  useEffect(() => {
    if (typeof window === "undefined" || editing) return
    const resolved = resolveEditingIdentity(window.location.hostname, pathname)
    setIdentity(resolved)
    const pageSections = isRealtyDirectIdentity(resolved)
      ? getPageSectionDefinitions(resolved).filter(([key]) => REALTY_DIRECT_SECTION_KEYS.includes(key) || key === "seo")
      : getPageSectionDefinitions(resolved)
    setSections(pageSections)
    setActiveKey(pageSections[0]?.[0] || "hero")
    setPageAvailable(Boolean(document.querySelector("main")))
    const resolvedSourceContract = getSourceModeContract({ ...resolved, sectionKey: "hero" })
      || getSourceModeContract({ ...resolved, sectionKey: "page-visual-1" })
    if (resolvedSourceContract) {
      rememberCodePageValues(document, resolved, captureEditablePageValues(document, resolved.pathname, resolvedSourceContract))
    }

  }, [pathname, editing])

  useEffect(() => watchEditorSession(window, (session) => {
    setEditorSession(session)
    if (!session) {
      editorLoad.current += 1
      setEditing(false)
      setEditorReady(false)
      setWorkflow({})
      setRecords({})
      setDirty(false)
      setPreviewOpen(false)
    }
  }), [])

  useEffect(() => {
    if (!editing) return
    const warning = (event) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warning)
    return () => window.removeEventListener("beforeunload", warning)
  }, [editing, dirty])

  const activeRecord = useMemo(() => {
    if (!identity || !activeKey) return null
    return records[activeKey] || emptyEditingRecord({ siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey })
  }, [records, identity, activeKey])
  const activeWorkflow = workflow[activeKey] || { published: null, drafts: [], versions: [], legacyRevisions: [] }
  const ownDraft = activeWorkflow.drafts.find((draft) => String(draft.ownerId) === String(editorSession?.user?.id))
  const sourceContract = getSourceModeContract({ ...identity, sectionKey: activeKey })

  const pushHistory = (nextRecords) => {
    const snapshot = JSON.stringify(nextRecords)
    if (snapshot === history[historyIndex]) return
    const nextHistory = history.slice(0, historyIndex + 1)
    nextHistory.push(snapshot)
    setHistory(nextHistory)
    setHistoryIndex(nextHistory.length - 1)
  }

  const updateActive = (patch, withHistory = true) => {
    if (!activeRecord) return
    const nextRecords = { ...records, [activeKey]: { ...activeRecord, ...patch } }
    if (sourceContract && activeRecord.sourceOverlay && !patch.sourceOverlay) {
      const nextSource = sourceOverlayFromVisualRecord(nextRecords[activeKey], pageValues.current[activeKey], sourceContract)
      const previousCss = new Map(activeRecord.sourceOverlay.ast.map((node) => [node.bindingKey, node.css || {}]))
      nextSource.ast = nextSource.ast.map((node) => ({ ...node, css: previousCss.get(node.bindingKey) || node.css }))
      nextRecords[activeKey] = { ...nextRecords[activeKey], sourceOverlay: nextSource }
    }
    setRecords(nextRecords)
    setDirty(JSON.stringify(nextRecords) !== initialSnapshot.current)
    if (withHistory) pushHistory(nextRecords)
  }

  const undo = () => {
    if (historyIndex <= 0) return
    const nextIndex = historyIndex - 1
    setHistoryIndex(nextIndex)
    const restored = JSON.parse(history[nextIndex])
    setRecords(restored)
    setDirty(JSON.stringify(restored) !== initialSnapshot.current)
    setRichContentText(JSON.stringify(restored[activeKey]?.richContent ?? null, null, 2))
    setPricingText(JSON.stringify(restored[activeKey]?.printPricing ?? null, null, 2))
  }

  const redo = () => {
    if (historyIndex >= history.length - 1) return
    const nextIndex = historyIndex + 1
    setHistoryIndex(nextIndex)
    const restored = JSON.parse(history[nextIndex])
    setRecords(restored)
    setDirty(JSON.stringify(restored) !== initialSnapshot.current)
    setRichContentText(JSON.stringify(restored[activeKey]?.richContent ?? null, null, 2))
    setPricingText(JSON.stringify(restored[activeKey]?.printPricing ?? null, null, 2))
  }

  const selectSection = (sectionKey) => {
    setActiveKey(sectionKey)
    setMessage("")
    setError("")
    setRichContentText(JSON.stringify(records[sectionKey]?.richContent ?? null, null, 2))
    setPricingText(JSON.stringify(records[sectionKey]?.printPricing ?? null, null, 2))
    const sectionContract = getSourceModeContract({ ...identity, sectionKey })
    if (sectionContract) {
      const sourceBase = sourceOverlayFromVisualRecord(records[sectionKey], pageValues.current[sectionKey], sectionContract)
      setSourceText(serializeSourceOverlay(records[sectionKey]?.sourceOverlay || sourceBase))
      setSourceError("")
      setSourceValid(Boolean(records[sectionKey]?.sourceOverlay))
    }
  }

  const openEditor = async () => {
    const request = ++editorLoad.current
    const currentIdentity = resolveEditingIdentity(window.location.hostname, window.location.pathname)
    const capability = getPageEditingCapability(currentIdentity)
    if (capability !== "universal") {
      setError("This page uses a dedicated editor or is not connected to visual page editing.")
      return
    }
    const initialSourceContract = getSourceModeContract({ ...currentIdentity, sectionKey: "hero" })
      || getSourceModeContract({ ...currentIdentity, sectionKey: "page-visual-1" })
    const liveValues = captureEditablePageValues(document, currentIdentity.pathname, initialSourceContract)
    pageValues.current = initialSourceContract ? rememberCodePageValues(document, currentIdentity, liveValues) : liveValues
    const configuredSections = withGenericVisualSections(getPageSectionDefinitions(currentIdentity), pageValues.current)
    const currentSections = isRealtyDirectIdentity(currentIdentity)
      ? configuredSections.filter(([key]) => REALTY_DIRECT_SECTION_KEYS.includes(key) || key === "seo")
      : configuredSections
    const currentKey = currentSections[0]?.[0] || "hero"
    setPageInventory(capturePageInventory(document, currentIdentity.pathname, initialSourceContract))
    setInventoryOpen(false)
    setIdentity(currentIdentity)
    setSections(currentSections)
    setActiveKey(currentKey)
    setEditing(true)
    setPanelMinimized(false)
    setEditorMode("visual")
    setMessage(""); setError("")
    setDetailImageFallback("")
    setDetailImageError(false)
    const currentToken = token()
    setEditorReady(false)

    const [draftResponse, mediaResponse] = await Promise.all([
      fetch(`/api/website-content/drafts?siteKey=${encodeURIComponent(currentIdentity.siteKey)}&pageKey=${encodeURIComponent(currentIdentity.pageKey)}`, { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null),
      fetch(`/api/website-content/media?_=${encodeURIComponent(Date.now())}`, { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null),
    ])
    if (request !== editorLoad.current) return

    const draftPayload = draftResponse?.ok ? await draftResponse.json().catch(() => null) : null
    if (request !== editorLoad.current) return
    if (!draftResponse?.ok || !Array.isArray(draftPayload?.result?.docs)) {
      const payload = await draftResponse?.json?.().catch(() => null)
      setError(normalizeEditorError(payload, "Could not load the private CMS draft state."))
      return
    }

    const mediaPayload = mediaResponse?.ok ? await mediaResponse.json().catch(() => null) : null
    if (request !== editorLoad.current) return
    if (!Array.isArray(mediaPayload?.docs)) {
      setError("Could not load the media library. Close the editor and try again.")
      return
    } else {
      setMedia(mediaPayload.docs)
    }

    const nextState = buildEditorState(draftPayload.result.docs, currentIdentity, currentSections, editorSession?.user?.id, pageValues.current)
    if (isRealtyDirectIdentity(currentIdentity)) {
      const mediaLookup = Object.fromEntries(mediaPayload.docs.map((item) => [
        String(item.id),
        item.url || item.sizes?.thumbnail?.url || '',
      ]))
      for (const record of Object.values(nextState.records)) {
        applyRealtyDirectRecord(document, record, mediaLookup)
      }
    }
    setWorkflow(nextState.workflow)
    setRecords(nextState.records)
    initialSnapshot.current = JSON.stringify(nextState.records)
    setHistory([JSON.stringify(nextState.records)])
    setHistoryIndex(0)
    setDirty(false)
    setEditorReady(true)
    setRichContentText(JSON.stringify(nextState.records[currentKey]?.richContent ?? null, null, 2))
    setPricingText(JSON.stringify(nextState.records[currentKey]?.printPricing ?? null, null, 2))
    const currentSourceContract = getSourceModeContract({ ...currentIdentity, sectionKey: currentKey })
    if (currentSourceContract) {
      const sourceBase = sourceOverlayFromVisualRecord(nextState.records[currentKey], pageValues.current[currentKey], currentSourceContract)
      setSourceText(serializeSourceOverlay(nextState.records[currentKey]?.sourceOverlay || sourceBase))
    }
  }

  const reloadWorkflow = async ({ resetSection = activeKey } = {}) => {
    const response = await fetch(`/api/website-content/drafts?siteKey=${encodeURIComponent(identity.siteKey)}&pageKey=${encodeURIComponent(identity.pageKey)}`, {
      headers: { Authorization: `Bearer ${token()}` },
      cache: "no-store",
    }).catch(() => null)
    const payload = response?.ok ? await response.json().catch(() => null) : null
    if (!response?.ok || !Array.isArray(payload?.result?.docs)) {
      setError(normalizeEditorError(payload, "Could not refresh the private CMS draft state."))
      return false
    }
    const nextState = buildEditorState(payload.result.docs, identity, sections, editorSession?.user?.id, pageValues.current)
    const previousBaseline = JSON.parse(initialSnapshot.current || "{}")
    const nextBaseline = { ...nextState.records }
    const nextRecords = { ...nextState.records }
    for (const [sectionKey] of sections) {
      const locallyDirty = JSON.stringify(records[sectionKey]) !== JSON.stringify(previousBaseline[sectionKey])
      if (sectionKey !== resetSection && locallyDirty) {
        nextRecords[sectionKey] = records[sectionKey]
        nextBaseline[sectionKey] = previousBaseline[sectionKey]
      }
    }
    if (isRealtyDirectIdentity(identity)) {
      const mediaLookup = Object.fromEntries(media.map((item) => [
        String(item.id),
        item.url || item.sizes?.thumbnail?.url || '',
      ]))
      for (const record of Object.values(nextRecords)) {
        applyRealtyDirectRecord(document, record, mediaLookup)
      }
    }
    setWorkflow(nextState.workflow)
    setRecords(nextRecords)
    initialSnapshot.current = JSON.stringify(nextBaseline)
    setDirty(JSON.stringify(nextRecords) !== initialSnapshot.current)
    const reloadedSection = nextRecords[resetSection]
    const reloadedContract = getSourceModeContract({ ...identity, sectionKey: resetSection })
    if (reloadedContract && reloadedSection) {
      const sourceBase = sourceOverlayFromVisualRecord(reloadedSection, pageValues.current[resetSection], reloadedContract)
      setSourceText(serializeSourceOverlay(reloadedSection.sourceOverlay || sourceBase))
      setSourceValid(Boolean(reloadedSection.sourceOverlay))
      setSourceError("")
    }
    return true
  }

  const postWorkflow = async (requestBody) => {
    const response = await fetch("/api/website-content/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify(requestBody),
    }).catch(() => null)
    const payload = await response?.json().catch(() => null)
    if (!response?.ok || !payload?.ok) {
      setError(normalizeEditorError(payload, "Unable to complete the draft operation."))
      return null
    }
    return payload.result === null ? true : payload.result
  }

  const handleInlineRecordChange = useCallback((sectionKey, snapshot) => {
    setRecords((current) => {
      const contract = getSourceModeContract({ ...identity, sectionKey })
      let nextSnapshot = snapshot
      if (contract && current[sectionKey]?.sourceOverlay) {
        const source = sourceOverlayFromVisualRecord(snapshot, pageValues.current[sectionKey], contract)
        const previousCss = new Map((current[sectionKey]?.sourceOverlay?.ast || []).map((node) => [node.bindingKey, node.css || {}]))
        source.ast = source.ast.map((node) => ({ ...node, css: previousCss.get(node.bindingKey) || node.css }))
        nextSnapshot = { ...snapshot, sourceOverlay: source }
      }
      return { ...current, [sectionKey]: nextSnapshot }
    })
  }, [identity])

  const handleInlineDraftSaved = useCallback((sectionKey, savedDraft) => {
    setWorkflow((current) => {
      const section = current[sectionKey] || { published: null, drafts: [] }
      return {
        ...current,
        [sectionKey]: {
          ...section,
          ownDraftId: savedDraft.id,
          drafts: [
            ...(section.drafts || []).filter((draft) => String(draft.ownerId) !== String(editorSession?.user?.id)),
            savedDraft,
          ],
        },
      }
    })
  }, [editorSession?.user?.id])

  const handleInlineDiscarded = useCallback(async (sectionKey) => {
    await reloadWorkflow({ resetSection: sectionKey })
  }, [reloadWorkflow])

  const directEditing = useRealtyInlineEditing({
    enabled: editing && editorMode === "visual",
    editorReady,
    identity,
    session: editorSession,
    records,
    workflow,
    media,
    visualValues: pageValues.current,
    token,
    onRecordChange: handleInlineRecordChange,
    onDraftSaved: handleInlineDraftSaved,
    onRecordDiscarded: handleInlineDiscarded,
  })

  const openPageAi = (selected = null) => {
    setPageAiContext({
      sectionKey: selected?.sectionKey || activeKey,
      selected: selected ? { ...selected } : null,
    })
    setPageAiOpen(true)
  }

  const acceptPageAiProposal = (operation, proposal, sectionKey, selected) => {
    const targetKey = operation === 'seo' ? 'seo' : sectionKey
    const targetRecord = records[targetKey] || emptyEditingRecord({
      siteKey: identity?.siteKey,
      pageKey: identity?.pageKey,
      sectionKey: targetKey,
    })
    if (operation === 'image' && proposal?.selectedImage && selected?.kind === 'image') {
      const image = media.find((item) => String(item.id) === String(proposal.selectedImage))
      directEditing.editSelectedImage(proposal.selectedImage, normalizePublicMediaUrl(image?.url) || '')
      setMessage('Approved PublicMedia image selected for this private draft.')
      return
    }
    if (proposal?.text && !['new_section', 'image', 'seo'].includes(operation) && selected) {
      directEditing.editSelectedValue(proposal.text)
      setMessage('AI proposal added to the selected content. Review it before publishing.')
      return
    }

    const uploadPageAiImage = async (file) => {
      const validationError = validatePublicMediaImageSize(file)
      if (validationError) throw new Error(normalizeEditorError(validationError, 'Upload failed.'))
      const upload = await uploadPublicMedia({
        file,
        altText: buildMediaAltText({ filename: file.name }),
        siteKey: identity?.siteKey || 'aheadterra',
        token: token(),
      })
      if (!upload?.ok || !upload.doc?.id) throw new Error(normalizeEditorError(upload?.error, 'Upload failed.'))
      const doc = upload.doc
      setMedia((current) => [doc, ...current.filter((item) => String(item.id) !== String(doc.id))])
      return doc
    }
    const patch = recordPatchForAiProposal(targetRecord, operation, proposal)
    if (!patch) {
      setError('The AI proposal cannot be applied to this field without changing unrelated content.')
      return
    }
    const nextRecords = { ...records, [targetKey]: { ...targetRecord, ...patch } }
    setRecords(nextRecords)
    setDirty(JSON.stringify(nextRecords) !== initialSnapshot.current)
    pushHistory(nextRecords)
    setActiveKey(targetKey)
    if (operation === 'new_section') {
      setRichContentText(JSON.stringify(nextRecords[targetKey].richContent ?? null, null, 2))
    }
    setMessage('AI proposal added to the private editor draft. Review or preview it before publishing.')
  }

  const enterSourceMode = () => {
    if (editorSession?.role !== "useradmin" || !sourceContract) return
    const sourceBase = sourceOverlayFromVisualRecord(activeRecord, pageValues.current[activeKey], sourceContract)
    setSourceText(serializeSourceOverlay(activeRecord.sourceOverlay || sourceBase))
    setSourceError("")
    setSourceValid(Boolean(activeRecord.sourceOverlay))
    setEditorMode("source")
  }

  const sourceCodeDrafts = activeRecord?.sourceOverlay?.codeDrafts || emptyCodeDrafts()

  const updateCodeDraft = (format, value) => {
    if (editorSession?.role !== "useradmin" || !sourceContract) return
    const parsed = parseSourceOverlay(sourceText, activeRecord.sectionKey || "page-visual-1", sourceContract.contractKey)
    const base = parsed.overlay || activeRecord.sourceOverlay || sourceOverlayFromVisualRecord(activeRecord, pageValues.current[activeKey], sourceContract)
    const nextDrafts = { ...sourceCodeDrafts, version: 1, [format]: value }
    updateActive({ sourceOverlay: { ...base, codeDrafts: nextDrafts } })
    const local = validateCodeDrafts(nextDrafts, base.scope)
    setSourceError(local.errors.join(' '))
    setSourceValid(false)
  }

  const applySourceText = (value, validate = false) => {
    setSourceText(value)
    setSourceValid(false)
    const expected = sourceOverlayFromVisualRecord(activeRecord, pageValues.current[activeKey], sourceContract)
    const parsed = parseSourceOverlay(value, activeRecord.sectionKey || "page-visual-1", sourceContract?.contractKey)
    const errors = [...parsed.errors]
    if (parsed.overlay) errors.push(...validateSourceOverlayAgainstVisual(parsed.overlay, expected, sourceContract))
    if (errors.length) {
      setSourceError(errors.join(' '))
      return null
    }
    if (parsed.overlay && activeRecord.sourceOverlay?.codeDrafts) {
      parsed.overlay.codeDrafts = { ...activeRecord.sourceOverlay.codeDrafts }
    }
    const next = overlayToVisualRecord(activeRecord, parsed.overlay, sourceContract)
    updateActive({
      title: next.title,
      subtitle: next.subtitle,
      ctaLabel: next.ctaLabel,
      ctaHref: next.ctaHref,
      items: next.items,
      sourceOverlay: next.sourceOverlay,
    })
    setSourceError("")
    setSourceValid(validate)
    return parsed.overlay
  }

  const validateSource = async () => {
    const parsed = parseSourceOverlay(sourceText, activeRecord.sectionKey || "page-visual-1", sourceContract?.contractKey)
    if (parsed.overlay && activeRecord.sourceOverlay?.codeDrafts) parsed.overlay.codeDrafts = { ...activeRecord.sourceOverlay.codeDrafts }
    const expected = sourceOverlayFromVisualRecord(activeRecord, pageValues.current[activeKey], sourceContract)
    const localErrors = [...parsed.errors, ...(parsed.overlay ? validateSourceOverlayAgainstVisual(parsed.overlay, expected, sourceContract) : [])]
    if (parsed.overlay?.codeDrafts) localErrors.push(...validateCodeDrafts(parsed.overlay.codeDrafts, parsed.overlay.scope).errors)
    if (localErrors.length) {
      setSourceError(localErrors.join(' '))
      setSourceValid(false)
      return
    }
    const validation = await postWorkflow({
      action: "validate-source",
      identity: { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey },
      sourceOverlay: parsed.overlay,
      visualContract: activeRecord.visualContract,
    })
    if (!validation?.sourceOverlay) return
    const next = overlayToVisualRecord(activeRecord, validation.sourceOverlay, sourceContract)
    updateActive({
      title: next.title,
      subtitle: next.subtitle,
      ctaLabel: next.ctaLabel,
      ctaHref: next.ctaHref,
      items: next.items,
      sourceOverlay: next.sourceOverlay,
    })
    setSourceText(serializeSourceOverlay(validation.sourceOverlay))
    setSourceError("")
    setSourceValid(true)
    setError("")
    setMessage("Source validated. Preview is available; nothing has been published.")
  }

  const updateSourceReview = (reviewAcknowledged) => {
    const parsed = parseSourceOverlay(sourceText, activeRecord.sectionKey || "page-visual-1", sourceContract?.contractKey)
    const source = parsed.overlay || sourceOverlayFromVisualRecord(activeRecord, pageValues.current[activeKey], sourceContract)
    const next = { ...source, ...(activeRecord.sourceOverlay?.codeDrafts ? { codeDrafts: { ...activeRecord.sourceOverlay.codeDrafts } } : {}), reviewAcknowledged }
    updateActive({ sourceOverlay: next })
    setSourceText(serializeSourceOverlay(next))
    setSourceError("")
    setSourceValid(Boolean(parsed.overlay || sourceValid))
  }

  const updateSourceMetadataReview = (metadataReviewAcknowledged) => {
    const parsed = parseSourceOverlay(sourceText, activeRecord.sectionKey || "hero", sourceContract?.contractKey)
    const source = parsed.overlay || sourceOverlayFromVisualRecord(activeRecord, pageValues.current[activeKey], sourceContract)
    const next = { ...source, ...(activeRecord.sourceOverlay?.codeDrafts ? { codeDrafts: { ...activeRecord.sourceOverlay.codeDrafts } } : {}), metadataReviewAcknowledged }
    updateActive({ sourceOverlay: next })
    setSourceText(serializeSourceOverlay(next))
    setSourceError("")
    setSourceValid(Boolean(parsed.overlay || sourceValid))
  }

  const save = async (status) => {
    if (!activeRecord || !editorReady) return
    if (editorMode === "source" && !sourceValid) {
      setError("Validate the source overlay before saving it.")
      return
    }
    if (identity?.pathname === "/printing-services" && activeKey === PRINTING_COVERAGE_CARDS
      && !printingCoverageCardsReady(activeRecord.items, pageValues.current[activeKey]?.items)) {
      setError("The saved coverage cards do not match the page. Resolve the card slots before saving.")
      return
    }
    if (identity?.pathname === "/printing-services" && [PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT].includes(activeKey)
      && !printingServicePointsReady(activeRecord.items, pageValues.current[activeKey]?.items)) {
      setError("The saved service points do not match the page. Resolve the point identities before saving.")
      return
    }
    if (identity?.pathname === "/printing-services" && activeKey === PRINTING_PAGE_LINKS
      && (!printingServicePointsReady(activeRecord.items, pageValues.current[activeKey]?.items)
        || activeRecord.items.some((item) => item.linkHref?.trim() && !safePrintingLinkHref(item.linkHref)))) {
      setError("The page links do not match the page or contain an invalid URL. Use a relative, HTTP, HTTPS, email, or telephone link.")
      return
    }
    if (isGenericVisualSection(activeKey)
      && !sourceContract
      && !activeRecord.visualContract?.directEditingContractKey
      && (!genericVisualReady(activeRecord.items, pageValues.current[activeKey]?.items)
        || activeRecord.items.some((item) => item.label.includes(':link:') && item.linkHref?.trim() && !safePrintingLinkHref(item.linkHref)))) {
      setError("The rendered page structure changed or a link is invalid. Reopen the editor before saving.")
      return
    }
    if (sourceContract && activeRecord.visualContractVersion === VISUAL_CONTRACT_VERSION) {
      const invalidLink = activeRecord.items.some((item) => item.label.includes(':link:') && item.linkHref?.trim() && !safePrintingLinkHref(item.linkHref))
      if (invalidLink) {
        setError("A visual link is invalid. Use a relative, HTTP, HTTPS, email, or telephone link.")
        return
      }
    }
    if (resolveEditingIdentity(window.location.hostname, pathname).pathname !== identity?.pathname) {
      setError("Return to the page being edited before saving, or close the editor to edit this page.")
      return
    }
    setMessage(""); setError("")
    const body = clone(activeRecord)
    if (sourceContract && pageValues.current[activeKey]?.visualNodes) {
      Object.assign(body, visualContractRecord(body, pageValues.current[activeKey]).record)
    }
    try {
      body.richContent = JSON.parse(richContentText)
      if (body.richContent !== null && (typeof body.richContent !== "object" || Array.isArray(body.richContent))) {
        throw new Error("Rich content must be a JSON object or null.")
      }
    } catch (parseError) {
      setError(`Rich content JSON is not valid: ${parseError.message}`)
      return
    }
    if (identity?.siteKey === "print" && activeKey === "pricing") {
      try {
        body.printPricing = JSON.parse(pricingText)
        if (body.printPricing !== null && (typeof body.printPricing !== "object" || Array.isArray(body.printPricing))) {
          throw new Error("Pricing must be a JSON object or null.")
        }
      } catch (parseError) {
        setError(`Pricing JSON is not valid: ${parseError.message}`)
        return
      }
    }
    body.items = serializeRepeatableItemImages(body.items)
    const sectionWorkflow = workflow[activeKey] || { published: null, drafts: [] }
    const identityBody = { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey }
    let savedDraft = ownDraft
    if (status === "draft" || dirty || !ownDraft) {
      savedDraft = await postWorkflow({
        action: "save",
        identity: identityBody,
        snapshot: body,
        expectedPublished: sectionWorkflow.published || null,
        revision: ownDraft?.revision ?? null,
      })
      if (!savedDraft) return
      const nextWorkflow = {
        ...sectionWorkflow,
        drafts: [
          ...sectionWorkflow.drafts.filter((draft) => String(draft.ownerId) !== String(editorSession?.user?.id)),
          savedDraft,
        ],
        ownDraftId: savedDraft.id,
      }
      setWorkflow((current) => ({ ...current, [activeKey]: nextWorkflow }))
      const nextRecords = { ...records, [activeKey]: savedDraft.snapshot }
      setRecords(nextRecords)
      const baseline = JSON.parse(initialSnapshot.current || "{}")
      baseline[activeKey] = savedDraft.snapshot
      initialSnapshot.current = JSON.stringify(baseline)
      setDirty(JSON.stringify(nextRecords) !== initialSnapshot.current)
    }

    if (status === "draft") {
      setMessage("Private draft saved. Published content is unchanged.")
      return
    }
    if (editorSession?.role !== "useradmin") {
      setError("Only a useradmin can publish WebsiteContent.")
      return
    }
    const published = await postWorkflow({
      action: "publish",
      identity: identityBody,
      revision: savedDraft.revision,
    })
    if (!published) return
    const refreshed = await reloadWorkflow({ resetSection: activeKey })
    if (refreshed) {
      setRichContentText(JSON.stringify(published.richContent ?? null, null, 2))
      setPricingText(JSON.stringify(published.printPricing ?? null, null, 2))
      setMessage("Published successfully. A complete immutable version was recorded.")
      router.refresh()
    }
  }

  const uploadItemMedia = async (event, itemIndex) => {
    const file = event.target.files?.[0]
    if (!file) return
    const sizeError = validatePublicMediaImageSize(file)
    if (sizeError) { setError(normalizeEditorError(sizeError, "Upload failed.")); event.target.value = ""; return }
    setUploading(true); setError("")
    const altText = buildMediaAltText({ itemLabel: activeRecord.items?.[itemIndex]?.label, filename: file.name })
    const upload = await uploadPublicMedia({ file, altText, siteKey: identity?.siteKey || "aheadterra", token: token() })
    setUploading(false)
    if (!upload.ok) {
      setError(normalizeEditorError(upload.error, "Upload failed."))
      return
    }
    const doc = upload.doc
    if (doc?.id) {
      const cacheKey = `${doc.updatedAt || doc.id}-${Date.now()}`
      const uploadedMedia = {
        ...doc,
        url: addMediaCacheBust(doc.url, cacheKey),
        thumbnailURL: addMediaCacheBust(doc.thumbnailURL, cacheKey),
        sizes: Object.fromEntries(Object.entries(doc.sizes || {}).map(([name, size]) => [name, { ...size, url: addMediaCacheBust(size?.url, cacheKey) }])),
      }
      setMedia((current) => [uploadedMedia, ...current.filter((item) => String(item.id) !== String(doc.id))])
      fetch(`/api/website-content/media?_=${encodeURIComponent(Date.now())}`, { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" })
        .then((response) => response.ok ? response.json() : null)
        .then((payload) => {
          const refreshed = Array.isArray(payload?.docs) ? payload.docs : null
          if (refreshed) setMedia([uploadedMedia, ...refreshed.filter((item) => String(item.id) !== String(doc.id))])
        })
        .catch(() => null)
      const items = [...(activeRecord.items || [])]
      items[itemIndex] = { ...items[itemIndex], image: doc.id }
      updateActive({ items })
      setItemMediaPickerIndex(null)
      setMessage("Item image uploaded and selected.")
    }
  }

  const removeItemImage = (itemIndex) => {
    if (!window.confirm("Remove the image relationship from this repeatable item?")) return
    const items = [...(activeRecord.items || [])]
    items[itemIndex] = { ...items[itemIndex], image: null }
    updateActive({ items })
    setItemMediaPickerIndex(null)
    setMessage("Item image removed.")
  }

  const uploadMedia = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const sizeError = validatePublicMediaImageSize(file)
    if (sizeError) { setError(normalizeEditorError(sizeError, "Upload failed.")); event.target.value = ""; return }
    setUploading(true); setError("")
    const altText = buildMediaAltText({ filename: file.name })
    const upload = await uploadPublicMedia({ file, altText, siteKey: identity?.siteKey || "aheadterra", token: token() })
    setUploading(false)
    if (!upload.ok) {
      setError(normalizeEditorError(upload.error, "Upload failed."))
      return
    }
    const doc = upload.doc
    if (doc?.id) {
      const cacheKey = `${doc.updatedAt || doc.id}-${Date.now()}`
      const uploadedMedia = {
        ...doc,
        url: addMediaCacheBust(doc.url, cacheKey),
        thumbnailURL: addMediaCacheBust(doc.thumbnailURL, cacheKey),
        sizes: Object.fromEntries(Object.entries(doc.sizes || {}).map(([name, size]) => [name, { ...size, url: addMediaCacheBust(size?.url, cacheKey) }])),
      }
      setMedia((current) => [uploadedMedia, ...current.filter((item) => String(item.id) !== String(doc.id))])
      setDetailImageError(false)
      updateActive({ image: doc.id, imageAltOverride: activeRecord.imageAltOverride || doc.altText || doc.filename || "" })
      setMessage("Image selected.")
    }
  }

  const closeEditor = () => {
    if (dirty && !window.confirm("Discard unsaved changes and close the editor?")) return
    editorLoad.current += 1
    setPreviewOpen(false)
    setEditing(false)
    setPanelMinimized(false)
  }

  const openDraftPreview = () => {
    if (editorMode === "source" && !sourceValid) {
      setError("Validate the source overlay before previewing it.")
      return
    }
    setPreviewNonce(crypto.randomUUID())
    setPreviewOpen(true)
  }

  useEffect(() => {
    if (!previewOpen || !previewIframeRef.current || !activeRecord || editorMode === "source") return

    const sendDraftPreview = () => {
      previewIframeRef.current?.contentWindow?.postMessage({
        type: "aheadterra-cms-preview",
        nonce: previewNonce,
        record: { ...activeRecord, status: "draft", _previewMediaLookup: Object.fromEntries(media.map((mediaItem) => [String(mediaItem.id), mediaItem.url || mediaItem.sizes?.thumbnail?.url || ""])) },
      }, "*")
    }

    const onPreviewReady = (event) => {
      if (!isPreviewReadyMessage(event, previewIframeRef.current?.contentWindow, window.location.origin, identity?.pathname, previewNonce)) return
      sendDraftPreview()
    }
    window.addEventListener("message", onPreviewReady)
    const timers = [100, 400, 900, 1500].map((delay) => window.setTimeout(sendDraftPreview, delay))
    return () => {
      window.removeEventListener("message", onPreviewReady)
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [previewOpen, activeRecord, media, identity?.pathname, previewNonce])

  const discardOwnDraft = async () => {
    if (!ownDraft || !window.confirm("Discard this private draft? Published content will remain unchanged.")) return
    const result = await postWorkflow({
      action: "discard",
      identity: { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey },
      draftId: ownDraft.id,
      revision: ownDraft.revision,
    })
    if (!result) return
    if (await reloadWorkflow({ resetSection: activeKey })) {
      setMessage("Private draft discarded. Published content is unchanged.")
      setRichContentText(JSON.stringify(activeWorkflow.published?.richContent ?? null, null, 2))
      setPricingText(JSON.stringify(activeWorkflow.published?.printPricing ?? null, null, 2))
    }
  }

  const publishReviewedDraft = async (draft) => {
    if (editorSession?.role !== "useradmin") return
    if (!window.confirm(`Publish the private draft from ${draft.ownerEmail || "another editor"}?`)) return
    const result = await postWorkflow({
      action: "publish",
      identity: { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey },
      draftId: draft.id,
      revision: draft.revision,
    })
    if (!result) return
    if (await reloadWorkflow({ resetSection: activeKey })) {
      setMessage("Reviewed draft published as a complete immutable version.")
      router.refresh()
    }
  }

  const discardReviewedDraft = async (draft) => {
    if (editorSession?.role !== "useradmin") return
    if (!window.confirm(`Discard the private draft from ${draft.ownerEmail || "another editor"}?`)) return
    const result = await postWorkflow({
      action: "discard",
      identity: { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey },
      draftId: draft.id,
      revision: draft.revision,
    })
    if (!result) return
    if (await reloadWorkflow({ resetSection: activeKey })) setMessage("Reviewed private draft discarded.")
  }

  const rollbackVersion = async (version) => {
    if (editorSession?.role !== "useradmin") return
    if (!window.confirm(`Roll back to complete version ${version.version}? This creates a new published version.`)) return
    const restored = await postWorkflow({
      action: "rollback",
      identity: { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey },
      version: Number(version.version),
      expectedPublished: activeWorkflow.published || null,
    })
    if (!restored) return
    if (await reloadWorkflow({ resetSection: activeKey })) {
      setRichContentText(JSON.stringify(restored.richContent ?? null, null, 2))
      setPricingText(JSON.stringify(restored.printPricing ?? null, null, 2))
      setMessage(`Version ${version.version} restored as a new complete published version.`)
      router.refresh()
    }
  }

  const moveItem = (index, direction) => {
    const items = [...(activeRecord?.items || [])]
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= items.length) return
    const [item] = items.splice(index, 1)
    items.splice(nextIndex, 0, item)
    updateActive({ items: items.map((entry, itemIndex) => ({ ...entry, sortOrder: itemIndex })) })
  }

  if (!editorSession) return null

  const editingCapability = getPageEditingCapability(identity || {
    pathname,
    siteKey: pathname === "/print" || pathname?.startsWith("/print/") ? "print" : "aheadterra",
  })

  if (editingCapability === "hidden") return null

  if (editingCapability === "print-product") {
    if (editorSession.role !== "useradmin") return null
    const product = printProducts.find((entry) => pathname === `/print/${entry.slug}`)
    return product ? <PrintProductDraftEditor key={product.slug} product={product} /> : null
  }

  const previewWidthClass = previewWidth === "mobile" ? "preview-mobile" : previewWidth === "tablet" ? "preview-tablet" : "preview-desktop"
  const isPrintDetailHero = identity?.siteKey === "print" && identity?.pathname?.startsWith("/print/") && activeKey === "hero"
  const isPrintingServicesRow = identity?.siteKey === "aheadterra" && identity?.pathname === "/printing-services" && (Boolean(printingServicesRowId(activeKey)) || PRINTING_SHOP_IMAGES.includes(activeKey))
  const isPrintingCoverageCards = identity?.siteKey === "aheadterra" && identity?.pathname === "/printing-services" && activeKey === PRINTING_COVERAGE_CARDS
  const isPrintingServicePoints = identity?.siteKey === "aheadterra" && identity?.pathname === "/printing-services" && [PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT].includes(activeKey)
  const isPrintingPageLinks = identity?.siteKey === "aheadterra" && identity?.pathname === "/printing-services" && activeKey === PRINTING_PAGE_LINKS
  const isGenericVisualCollection = isGenericVisualSection(activeKey)
  const isFixedPrintingCollection = isPrintingCoverageCards || isPrintingServicePoints || isPrintingPageLinks || isGenericVisualCollection
  const isRealtyDirectPage = isRealtyDirectIdentity(identity)
  const isRealtyDirectHero = isRealtyDirectPage && activeKey === "hero"
  const capturedRow = pageValues.current[activeKey] || {}
  const rowHasField = (field) => Object.prototype.hasOwnProperty.call(capturedRow, field)
  const canEditRowImage = !isRealtyDirectPage && !isFixedPrintingCollection && (!isPrintingServicesRow || rowHasField("fallbackImageSrc"))
  const detailHeroImage = isPrintDetailHero && activeRecord?.image
    ? resolveRepeatableItemImageUrl({ image: activeRecord.image }, media)
    : detailImageFallback
  const realtyMediaLookup = Object.fromEntries(media.map((item) => [
    String(item.id),
    item.url || item.sizes?.thumbnail?.url || '',
  ]))
  const updateRealtyDirectValue = (bindingKey, value) => {
    const node = getRealtyDirectNode(bindingKey)
    if (!node || !activeRecord) return
    const next = updateRealtyDirectSnapshot(activeRecord, node, value)
    applyRealtyDirectRecord(document, next, realtyMediaLookup)
    updateActive(next)
  }
  const currentSectionImage = identity?.siteKey === "aheadterra" && identity?.pathname === "/printing-services" && (activeKey === "about" || isPrintingServicesRow)
    ? (activeRecord?.image ? resolveRepeatableItemImageUrl({ image: activeRecord.image }, media) : activeRecord?.fallbackImageSrc)
    : ""
  const fieldSource = (field) => ownDraft ? "Private draft" : activeWorkflow.published?.[field] ? "Published CMS" : pageValues.current[activeKey]?.[field] ? "Legacy page" : "Not connected"

  return createPortal(
    <>
      {!editing ? (
        pageAvailable ? (
          <button type="button" className="universal-cms-edit" onClick={openEditor}>{identity?.siteKey === "print" ? "Edit Print" : "Edit Page"}</button>
        ) : (
          <div className="universal-cms-unavailable" role="status">CMS visual bindings unavailable for this page.</div>
        )
      ) : (
        <aside className={`universal-cms-panel ${panelMinimized ? "universal-cms-panel-minimized" : ""}`} aria-label="Universal AheadTerra page editor">
          <div className="universal-cms-head">
            <div><strong>{identity?.siteKey === "print" ? "Edit print" : `Edit ${identity?.siteKey || "AheadTerra"}`}</strong><span>{identity?.pathname || "/"} · {identity?.pageKey}</span></div>
            <div className="universal-cms-history">
              <button type="button" className="universal-cms-preview-button" onClick={openDraftPreview}>Preview</button>
              {directEditing.active ? <button type="button" className="universal-cms-inline-edit-button" onClick={() => setPanelMinimized(true)}>Edit on page</button> : null}
              {editorSession?.role === "useradmin" ? <button type="button" className="universal-cms-inline-edit-button" onClick={() => openPageAi()}>AI Assistant</button> : null}
              <button type="button" onClick={undo} disabled={historyIndex <= 0}>Undo</button>
              <button type="button" onClick={redo} disabled={historyIndex >= history.length - 1}>Redo</button>
              <button type="button" className="universal-cms-close" onClick={closeEditor} aria-label="Close editor">Close (X)</button>
            </div>
          </div>

          <div className="universal-cms-tabs">
            {sections.map(([key, label]) => <button type="button" key={key} className={activeKey === key ? "active" : ""} onClick={() => selectSection(key)}>{label}</button>)}
          </div>
          {editorSession?.role === "useradmin" && sourceContract ? (
            <div className="universal-cms-mode-switch" role="group" aria-label="Editor mode">
              <button type="button" className={editorMode === "visual" ? "active" : ""} onClick={() => setEditorMode("visual")}>Visual Mode</button>
              <button type="button" className={editorMode === "source" ? "active" : ""} onClick={enterSourceMode}>Source Code Mode</button>
            </div>
          ) : null}

          {message ? <div className="universal-cms-success">{message}</div> : null}
          {identity?.pathname !== resolveEditingIdentity(typeof window === "undefined" ? "" : window.location.hostname, pathname).pathname ? <div className="universal-cms-error">Return to the page being edited before saving, or close the editor to edit this page.</div> : null}
          {error ? <div className="universal-cms-error">{error}</div> : null}

          <div className={`universal-cms-body ${editorMode === "source" ? "source-mode" : ""}`}>
          {!editorReady && !error ? <div role="status">Loading editor content...</div> : null}
          {editorReady && activeRecord ? (
            <>
              {editorMode === "source" ? (
                <div className="universal-cms-source-editor source-panel">
                  <div className="universal-cms-source-head">
                    <div>
                      <strong>HTML-like source</strong>
                      <span>Admin-only CMS overlay for the selected page section. Add/remove elements and JavaScript are disabled.</span>
                    </div>
                    <div className="universal-cms-code-actions">
                      <button type="button" onClick={() => setCodeDrawerOpen((open) => !open)} aria-expanded={codeDrawerOpen}>{codeDrawerOpen ? "Close Code Drawer" : "Open Code Drawer"}</button>
                      <button type="button" onClick={validateSource}>Validate source</button>
                    </div>
                  </div>
                  <div className="universal-cms-code-editor">
                    <pre aria-hidden="true">{highlightedSource(sourceText)}</pre>
                    <textarea
                      aria-label="Source code for selected section"
                      spellCheck={false}
                      value={sourceText}
                      onChange={(event) => applySourceText(event.target.value)}
                    />
                  </div>
                  {codeDrawerOpen ? (
                    <div className="universal-code-drawer" aria-label="Advanced code drafts drawer">
                      <div className="universal-code-drawer-head">
                        <strong>Advanced code drawer</strong>
                        <span>Private inert drafts only. HTML is the published source; JavaScript and React/JSX are never executed on the public page.</span>
                      </div>
                      <div className="universal-code-drawer-tabs" role="tablist" aria-label="Code draft format">
                        {[
                          ['html', 'Approved HTML'],
                          ['css', 'Scoped CSS'],
                          ['javascript', 'JavaScript draft'],
                          ['react', 'React / JSX draft'],
                        ].map(([format, label]) => (
                          <button type="button" role="tab" aria-selected={codeFormat === format} className={codeFormat === format ? 'active' : ''} key={format} onClick={() => setCodeFormat(format)}>{label}</button>
                        ))}
                      </div>
                      {codeFormat === 'html' ? (
                        <p className="universal-code-drawer-note">The approved HTML-like AST is edited in the Structured Source Editor above. It remains identity-locked and safely rendered from elements, never injected as raw HTML.</p>
                      ) : (
                        <textarea
                          className="universal-code-drawer-input"
                          aria-label={`${codeFormat === 'css' ? 'Scoped CSS' : codeFormat === 'javascript' ? 'JavaScript draft' : 'React JSX draft'}`}
                          spellCheck={false}
                          value={sourceCodeDrafts[codeFormat] || ''}
                          onChange={(event) => updateCodeDraft(codeFormat, event.target.value)}
                          placeholder={codeFormat === 'css'
                            ? `[data-cms-scope="${activeRecord.sectionKey}"] [data-cms-key="..."] { color: #0f172a; }`
                            : '// Private inert draft. Not executed or published to the public page.'}
                        />
                      )}
                      <p className="universal-code-drawer-warning">{codeFormat === 'css' ? 'CSS selectors must stay inside the current section scope; URLs, positioning escapes and unsupported properties are blocked.' : codeFormat === 'html' ? 'Approved tags, links, images and attributes continue to be validated server-side.' : 'Draft text is stored only with validated private overlays. Browser APIs, network APIs, imports and event handlers are denied.'}</p>
                      <CodeScopeManager identity={identity} session={editorSession} token={token} />
                    </div>
                  ) : null}
                  {sourceError ? <p className="universal-cms-error">{sourceError}</p> : null}
                  {!sourceError && sourceValid ? <p className="universal-cms-success">Source is canonical, validated, and ready for preview.</p> : null}
                  {sourceContract?.requiresReview ? (
                    <label className="universal-cms-source-review">
                      <input
                        type="checkbox"
                        checked={activeRecord.sourceOverlay?.reviewAcknowledged === true}
                        onChange={(event) => updateSourceReview(event.target.checked)}
                      />
                      I reviewed this policy/legal source change and confirm it is approved for publication.
                    </label>
                  ) : null}
                  {sourceContract?.requiresMetadataReview ? (
                    <label className="universal-cms-source-review">
                      <input
                        type="checkbox"
                        checked={activeRecord.sourceOverlay?.metadataReviewAcknowledged === true}
                        onChange={(event) => updateSourceMetadataReview(event.target.checked)}
                      />
                      I reviewed that page metadata and JSON-LD remain unchanged while only visible hero source is edited.
                    </label>
                  ) : null}
                  <p className="universal-cms-source-help">Allowed elements: div, section, article, p, span, headings, strong, em, lists, br, a and img. Images require existing PublicMedia IDs.</p>
                  {sourceContract?.nested ? <p className="universal-cms-source-help universal-cms-source-legend"><span>Editable</span><span>Read-only: structure, images, or locked destinations</span></p> : null}
                </div>
              ) : null}
              {pageInventory.length ? (
                <details className="universal-cms-page-inventory" onToggle={(event) => setInventoryOpen(event.currentTarget.open)}>
                  <summary>Existing page content ({pageInventory.length} elements)</summary>
                  <p>These are rendered page values. Mapped fields show their source; other sources are not yet individually mapped. Only connected fields below are editable here.</p>
                  {inventoryOpen ? (
                  <div className="universal-cms-page-inventory-list">
                    {pageInventory.map((entry, index) => entry.kind === 'image' ? (
                      <div key={index}><img src={entry.src} alt={entry.text} loading="lazy" /><span>{entry.text}</span><small>{entry.src}</small><small>{inventoryFieldSources(entry, identity.pathname, workflow, media)}</small><small>{inventoryClassification(entry, identity.pathname, workflow, media)}</small><small>{inventoryExplanation(entry, identity.pathname, workflow, media)}</small>{entry.field === "image" && sections.some(([key]) => key === entry.sectionKey) ? <button type="button" onClick={() => selectSection(entry.sectionKey)}>Edit section</button> : null}</div>
                    ) : (
                      <div key={index}><strong>{entry.kind.toUpperCase()}</strong><span style={entry.appearance}>{entry.text}</span>{entry.href ? <small>{entry.href}</small> : null}<small>{inventoryFieldSources(entry, identity.pathname, workflow, media)}</small><small>{inventoryClassification(entry, identity.pathname, workflow, media)}</small><small>{inventoryExplanation(entry, identity.pathname, workflow, media)}</small>{["title", "subtitle", "cta-href", "card-title", "card-text", "service-point", "page-link"].includes(entry.field) && sections.some(([key]) => key === entry.sectionKey) ? <button type="button" onClick={() => selectSection(entry.sectionKey)}>Edit section</button> : null}</div>
                    ))}
                  </div>
                  ) : null}
                </details>
              ) : null}
              {pageValues.current[activeKey] ? (
                <p className="universal-cms-source">
                  {ownDraft ? "Inputs: your private draft." : activeWorkflow.published ? "Inputs: published CMS content, with current legacy page values where CMS fields are empty." : "Inputs: current legacy page values. Saving connects these fields to a private CMS draft."}
                </p>
              ) : null}
              {isGenericVisualCollection ? (
                <>
                  {activeWorkflow.visualContractConflicts?.length ? (
                    <div className="universal-cms-contract-conflicts" role="status">
                      <strong>Code/content synchronization conflicts</strong>
                      {activeWorkflow.visualContractConflicts.map((conflict) => <p key={`${conflict.code}:${conflict.bindingKey}`}>{conflict.message}</p>)}
                      <span>Safe content can still be edited. Conflicted values are retained and are not applied to mismatched code.</span>
                    </div>
                  ) : null}
                <p className="universal-cms-source">Inputs: actual rendered page text, image thumbnails, and links. Stable bindings reconcile code changes; conflicts are reported below.</p>
                </>
              ) : null}
              {isPrintingServicesRow && !pageValues.current[activeKey] ? <p>This section was not found on the rendered page; no page fields can be edited.</p> : null}
              {(!isPrintingServicesRow && !isFixedPrintingCollection) || (isPrintingServicesRow && rowHasField("title")) ? <label>{isRealtyDirectHero ? "Hero Heading" : "Title"} {pageValues.current[activeKey] ? <small>({fieldSource("title")})</small> : null}<input value={activeRecord.title || ""} onChange={(event) => isRealtyDirectHero ? updateRealtyDirectValue('realty-home:hero-title', event.target.value) : updateActive({ title: event.target.value })} /></label> : null}
              {(!isPrintingServicesRow && !isFixedPrintingCollection) || (isPrintingServicesRow && rowHasField("subtitle")) ? <label>{isRealtyDirectHero ? "Hero Description" : "Subtitle"} {pageValues.current[activeKey] ? <small>({fieldSource("subtitle")})</small> : null}<textarea rows={4} value={activeRecord.subtitle || ""} onChange={(event) => isRealtyDirectHero ? updateRealtyDirectValue('realty-home:hero-subtitle', event.target.value) : updateActive({ subtitle: event.target.value })} /></label> : null}
              {isRealtyDirectHero ? (
                <div className="universal-cms-grid">
                  <label>WhatsApp Button Label
                    <input value={activeRecord.ctaLabel || ""} onChange={(event) => updateRealtyDirectValue('realty-home:hero-primary-label', event.target.value)} />
                    <small>WhatsApp destination locked</small>
                    <input value={getRealtyDirectNode('realty-home:hero-primary-label').lockedHref} readOnly />
                  </label>
                  <label>Checkout Button Label
                    <input
                      value={activeRecord.items?.find((item) => item.label === 'named-hero:secondary-link')?.text || ""}
                      onChange={(event) => updateRealtyDirectValue('realty-home:hero-secondary-label', event.target.value)}
                    />
                    <small>Checkout destination locked</small>
                    <input value={getRealtyDirectNode('realty-home:hero-secondary-label').lockedHref} readOnly />
                  </label>
                </div>
              ) : null}
              {!isRealtyDirectPage && !isPrintingServicesRow && !isFixedPrintingCollection ? <>
              <label>Rich content (Lexical JSON)
                <textarea
                  rows={8}
                  spellCheck={false}
                  value={richContentText}
                  onChange={(event) => {
                    const value = event.target.value
                    setRichContentText(value)
                    try {
                      const parsed = JSON.parse(value)
                      if (parsed !== null && (typeof parsed !== "object" || Array.isArray(parsed))) throw new Error("Rich content must be a JSON object or null.")
                      updateActive({ richContent: parsed })
                      setError("")
                    } catch (parseError) {
                      setError(`Rich content JSON is not valid: ${parseError.message}`)
                    }
                  }}
                />
              </label>
              <div className="universal-cms-grid">
                <label>CTA label {pageValues.current[activeKey] ? <small>({fieldSource("ctaLabel")})</small> : null}<input value={activeRecord.ctaLabel || ""} onChange={(event) => updateActive({ ctaLabel: event.target.value })} /></label>
                <label>CTA href {pageValues.current[activeKey] ? <small>({fieldSource("ctaHref")})</small> : null}
                  <input
                    value={activeRecord.ctaHref || ""}
                    readOnly={Boolean(sourceContract?.nodes?.some((node) => node.hrefField === "ctaHref" && node.editableHref === false))}
                    onChange={(event) => updateActive({ ctaHref: event.target.value })}
                  />
                  {sourceContract?.nodes?.some((node) => node.hrefField === "ctaHref" && node.editableHref === false)
                    ? <small>Destination locked by the Source contract.</small>
                    : null}
                </label>
              </div>
              <label className="universal-cms-check"><input type="checkbox" checked={Boolean(activeRecord.ctaExternal)} onChange={(event) => updateActive({ ctaExternal: event.target.checked })} /> Open CTA externally</label>
              <div className="universal-cms-grid">
                <label>Fallback image URL<input value={activeRecord.fallbackImageSrc || ""} onChange={(event) => updateActive({ fallbackImageSrc: event.target.value })} /></label>
                <label>Image fit<select value={activeRecord.objectFit || "cover"} onChange={(event) => updateActive({ objectFit: event.target.value })}><option value="cover">Cover</option><option value="contain">Contain</option><option value="fill">Fill</option></select></label>
              </div>
              <div className="universal-cms-grid">
                <label>Image width<input type="number" min="1" value={activeRecord.width ?? ""} onChange={(event) => updateActive({ width: event.target.value ? Number(event.target.value) : null })} /></label>
                <label>Image height<input type="number" min="1" value={activeRecord.height ?? ""} onChange={(event) => updateActive({ height: event.target.value ? Number(event.target.value) : null })} /></label>
                <label>Image loading<select value={activeRecord.loading || "lazy"} onChange={(event) => updateActive({ loading: event.target.value })}><option value="lazy">Lazy</option><option value="eager">Eager</option></select></label>
                <label>Section order<input type="number" value={activeRecord.sortOrder ?? 0} onChange={(event) => updateActive({ sortOrder: Number(event.target.value) })} /></label>
              </div>
              <label className="universal-cms-check"><input type="checkbox" checked={activeRecord.visible !== false} onChange={(event) => updateActive({ visible: event.target.checked })} /> Visible when published</label>
              </> : isPrintingServicesRow && canEditRowImage ? <label>Image URL<input value={activeRecord.fallbackImageSrc || ""} onChange={(event) => updateActive({ fallbackImageSrc: event.target.value, image: null })} /></label> : null}

              {isPrintingCoverageCards ? (
                printingCoverageCardsReady(activeRecord.items, capturedRow.items) ? (
                  <div className="universal-cms-repeatable">
                    <strong>Local coverage cards</strong>
                    {capturedRow.items.map((original) => {
                      const index = activeRecord.items.findIndex((item) => item.sortOrder === original.sortOrder)
                      const item = activeRecord.items[index]
                      if (!item) return null
                      return <div className="universal-cms-item" key={original.sortOrder}>
                        <label>Card {original.sortOrder} title<input value={item.label || ""} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], label: event.target.value }; updateActive({ items }) }} /></label>
                        <label>Card {original.sortOrder} description<textarea rows={3} value={item.text || ""} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) }} /></label>
                      </div>
                    })}
                  </div>
                ) : <p className="universal-cms-error">The saved coverage cards do not match the page. Resolve the card slots before editing.</p>
              ) : null}
              {isPrintingServicePoints ? (
                printingServicePointsReady(activeRecord.items, capturedRow.items) ? (
                  <div className="universal-cms-repeatable">
                    <strong>{activeKey === PRINTING_DETAIL_TEXT ? "Additional text" : "Service list points"}</strong>
                    {capturedRow.items.map((original, position) => {
                      const index = activeRecord.items.findIndex((item) => item.label === original.label)
                      const item = activeRecord.items[index]
                      return <div className="universal-cms-item" key={original.label}>
                        <label>Point {position + 1}<textarea rows={3} value={item.text || ""} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) }} /></label>
                      </div>
                    })}
                  </div>
                ) : <p className="universal-cms-error">The saved service points do not match the page. Resolve the point identities before editing.</p>
              ) : null}
              {isPrintingPageLinks ? (
                printingServicePointsReady(activeRecord.items, capturedRow.items) ? (
                  <div className="universal-cms-repeatable">
                    <strong>Page links</strong>
                    {capturedRow.items.map((original, position) => {
                      const index = activeRecord.items.findIndex((item) => item.label === original.label)
                      const item = activeRecord.items[index]
                      return <div className="universal-cms-item" key={original.label}>
                        <label>Link {position + 1} label<input value={item.text || ""} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) }} /></label>
                        <label>Link {position + 1} URL<input value={item.linkHref || ""} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], linkHref: event.target.value }; updateActive({ items }) }} /></label>
                      </div>
                    })}
                  </div>
                ) : <p className="universal-cms-error">The saved page links do not match the page. Resolve the link identities before editing.</p>
              ) : null}
              {isGenericVisualCollection ? (
                ((sourceContract && activeRecord.visualContractVersion === VISUAL_CONTRACT_VERSION)
                  || activeRecord.visualContract?.directEditingContractKey
                  || genericVisualReady(activeRecord.items, capturedRow.items)) ? (
                  <div className="universal-cms-repeatable">
                    <strong>Rendered page content</strong>
                    {capturedRow.items.map((original, position) => {
                      const index = activeRecord.items.findIndex((item) => item.label === original.label)
                      const item = activeRecord.items[index]
                      const directNode = isRealtyDirectPage ? getRealtyDirectNode(original.label) : null
                      if (!item) return null
                      const isImage = directNode?.kind === 'image' || original.label.includes(':image:')
                      const isLink = directNode?.kind === 'link' || original.label.includes(':link:')
                      const visualNode = capturedRow.visualNodes?.find((node) => node.bindingKey === original.label)
                      const selectedImage = isImage
                        ? resolveRepeatableItemImageUrl({ image: item.image }, media) || visualNode?.imageSrc || original.linkHref
                        : ""
                      const fieldLabel = directNode?.editorLabel || (isImage ? `Image ${position + 1}` : isLink ? `Button/link ${position + 1}` : `Text ${position + 1}`)
                      const lockedHref = directNode?.lockedHref || item.linkHref || ""
                      return (
                        <div className="universal-cms-item universal-cms-visual-item" key={original.label}>
                          {isImage ? (
                            <div className="universal-cms-item-image">
                              <div className="universal-cms-item-image-preview">
                                {selectedImage ? <img data-cms-image="1" src={selectedImage} alt={item.text || "Page image"} /> : null}
                                <div><strong>{fieldLabel}</strong><span>{selectedImage ? "Current public page image" : "No image selected"}</span></div>
                              </div>
                              <label>Alt text<input value={item.text || ""} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) }} /></label>
                              <div className="universal-cms-item-image-actions">
                                <button type="button" onClick={() => setItemMediaPickerIndex(index)}>Choose image</button>
                                <label>{uploading ? "Uploading..." : "Upload Image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || editorSession?.role !== "useradmin"} onChange={(event) => uploadItemMedia(event, index)} /></label>
                                {item.image ? <button type="button" className="universal-cms-remove-image" onClick={() => { const items = [...activeRecord.items]; items[index] = { ...items[index], image: null }; updateActive({ items }) }}>Use original page image</button> : null}
                              </div>
                            </div>
                          ) : (
                            <>
                              <label>{fieldLabel}
                                {directNode?.control === 'textarea' ? (
                                  <textarea
                                    rows={3}
                                    value={item.text || ""}
                                    onChange={(event) => directNode ? updateRealtyDirectValue(original.label, event.target.value) : (() => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) })()}
                                  />
                                ) : (
                                  <input
                                    value={item.text || ""}
                                    onChange={(event) => directNode ? updateRealtyDirectValue(original.label, event.target.value) : (() => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) })()}
                                  />
                                )}
                              </label>
                              {isLink ? (
                                <label>Locked destination
                                  <input value={lockedHref} readOnly />
                                  <small>Only the visible label can be edited.</small>
                                </label>
                              ) : null}
                            </>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : <p className="universal-cms-error">The rendered page structure changed. Close and reopen the editor before editing.</p>
              ) : null}

              {isPrintDetailHero ? (
                <div className="universal-cms-item-image-preview">
                  {detailHeroImage && !detailImageError
                    ? <img data-cms-image="1" src={detailHeroImage} alt={activeRecord.imageAltOverride || activeRecord.title || "Product image"} onError={() => setDetailImageError(true)} />
                    : <div className="universal-cms-item-image-placeholder" role="status">Image unavailable</div>}
                  <div><strong>Product image</strong><span>Choose an image below to change this detail page.</span></div>
                </div>
              ) : null}
              {currentSectionImage ? (
                <div className="universal-cms-item-image-preview">
                  <img data-cms-image="1" src={currentSectionImage} alt={activeRecord.imageAltOverride || "Current page image"} />
                  <div><strong>Current page image</strong><span>Select or upload a replacement below; the published page remains unchanged until publication.</span></div>
                </div>
              ) : null}

              {activeKey === "seo" ? (
                <div className="universal-cms-seo">
                  <label>Meta Title<input maxLength={100} value={activeRecord.seo?.metaTitle || ""} placeholder="Uses existing page title when empty" onChange={(event) => updateActive({ seo: { ...(activeRecord.seo || {}), metaTitle: event.target.value } })} /></label>
                  <label>Meta Description<textarea rows={3} maxLength={320} value={activeRecord.seo?.metaDescription || ""} placeholder="Uses existing page description when empty" onChange={(event) => updateActive({ seo: { ...(activeRecord.seo || {}), metaDescription: event.target.value } })} /></label>
                  <label>Keywords<textarea rows={2} maxLength={500} value={activeRecord.seo?.keywords || ""} placeholder="Comma-separated; uses existing keywords when empty" onChange={(event) => updateActive({ seo: { ...(activeRecord.seo || {}), keywords: event.target.value } })} /></label>
                  <div className="universal-cms-seo-media">
                    <strong>Open Graph image</strong>
                    <div className="universal-cms-media-grid">
                      {media.map((item) => {
                        const url = normalizePublicMediaUrl(item.url) || normalizePublicMediaUrl(item.sizes?.thumbnail?.url) || ""
                        if (!url) return null
                        const selectedSeoImageId = typeof activeRecord.seo?.openGraphImage === "object"
                          ? activeRecord.seo.openGraphImage?.id
                          : activeRecord.seo?.openGraphImage
                        return <button type="button" key={item.id} className={String(selectedSeoImageId || "") === String(item.id) ? "selected" : ""} onClick={() => updateActive({ seo: { ...(activeRecord.seo || {}), openGraphImage: item.id } })}>
                          <img data-cms-image="1" src={url} alt={item.altText || item.filename || "Open Graph image"} />
                          <span>{item.filename || "Untitled media"}</span>
                        </button>
                      })}
                    </div>
                    {activeRecord.seo?.openGraphImage ? <button type="button" onClick={() => updateActive({ seo: { ...(activeRecord.seo || {}), openGraphImage: null } })}>Use existing Open Graph image</button> : null}
                  </div>
                  <label>Canonical URL<input value={activeRecord.canonicalUrl || ""} onChange={(event) => updateActive({ canonicalUrl: event.target.value })} /></label>
                  <label>Scheduled publication<input type="datetime-local" value={activeRecord.scheduledAt ? String(activeRecord.scheduledAt).slice(0, 16) : ""} onChange={(event) => updateActive({ scheduledAt: event.target.value ? new Date(event.target.value).toISOString() : null })} /></label>
                </div>
              ) : null}
              {identity?.siteKey !== "print" ? (
                <ReusableBlocksEditor
                  blocks={activeRecord.blocks || []}
                  media={media}
                  identity={identity}
                  onChange={(blocks) => updateActive({ blocks })}
                />
              ) : null}
              {identity?.siteKey === "print" && activeKey === "pricing" ? (
                <label>Print pricing configuration (JSON)
                  <textarea rows={8} spellCheck={false} value={pricingText} onChange={(event) => {
                    const value = event.target.value
                    setPricingText(value)
                    try {
                      const parsed = JSON.parse(value)
                      if (parsed !== null && (typeof parsed !== "object" || Array.isArray(parsed))) throw new Error("Pricing must be a JSON object or null.")
                      updateActive({ printPricing: parsed })
                      setError("")
                    } catch (parseError) {
                      setError(`Pricing JSON is not valid: ${parseError.message}`)
                    }
                  }} />
                </label>
              ) : null}

              {canEditRowImage ? <><div className="universal-cms-media">
                <strong>Shared Public Media Library</strong>
                <div className="universal-cms-media-grid">
                  {media.map((item) => {
                    const cardUrl = normalizePublicMediaUrl(item.url) || normalizePublicMediaUrl(item.sizes?.thumbnail?.url) || ""
                    return (
                      <button type="button" key={item.id} className={String(activeRecord.image?.id || activeRecord.image) === String(item.id) ? "selected" : ""} onClick={() => { setDetailImageError(false); updateActive({ image: item.id, imageAltOverride: activeRecord.imageAltOverride || item.altText || item.filename || "" }) }}>
                        {mediaCardErrors[item.id] || !cardUrl
                          ? <span className="universal-cms-media-error">Image unavailable</span>
                          : <img data-cms-image="1" src={addMediaCacheBust(cardUrl, item.updatedAt || item.id)} alt={item.altText || item.filename || "Media"} onError={() => setMediaCardErrors((current) => ({ ...current, [item.id]: true }))} />}
                        <span>{item.filename || "Untitled media"}</span>
                      </button>
                    )
                  })}
                </div>
                <label>{uploading ? "Uploading..." : "Upload or replace public image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || editorSession?.role !== "useradmin"} onChange={uploadMedia} /></label>
              </div>

              <label>Image alt override<input value={activeRecord.imageAltOverride || ""} onChange={(event) => updateActive({ imageAltOverride: event.target.value })} /></label>
              </> : null}

              {!isRealtyDirectHero && !isPrintingServicesRow && !isFixedPrintingCollection ? <div className="universal-cms-repeatable">
                <strong>Repeatable Items</strong>
                {(activeRecord.items || []).map((item, index) => (
                  <div className="universal-cms-item" key={`${item.id || index}`}>
                    <input value={item.label || ""} placeholder="Label" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], label: event.target.value }; updateActive({ items }) }} />
                    <textarea rows={2} value={item.text || ""} placeholder="Text" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) }} />
                    <input value={item.linkLabel || ""} placeholder="Link label" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], linkLabel: event.target.value }; updateActive({ items }) }} />
                    <input value={item.linkHref || ""} placeholder="Link URL" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], linkHref: event.target.value }; updateActive({ items }) }} />
                    {(() => {
                      const selectedMedia = findRepeatableItemMedia(item.image, media)
                      const printProduct = identity?.siteKey === 'print'
                        ? printProducts.find((product) => item.linkHref === `/print/${product.slug}`)
                          || printProducts.find((product) => String(item.label || '').trim().toLowerCase() === String(product.name || '').trim().toLowerCase())
                        : null
                      const resolvedImageUrl = resolveRepeatableItemImageUrl(item, media, printProduct?.image || '')
                      const selectedImageId = selectedMedia?.id || resolveRepeatableItemImageId(item.image)
                      return (
                        <div className="universal-cms-item-image">
                          {resolvedImageUrl ? (
                            <div className="universal-cms-item-image-preview">
                              <img data-cms-image="1" src={addMediaCacheBust(resolvedImageUrl, selectedMedia?.updatedAt || selectedMedia?.id || "legacy")} alt={selectedMedia?.altText || selectedMedia?.filename || selectedImageId || item.label || "Repeatable item image"} />
                              <div><strong>Selected image</strong><span>{selectedMedia?.filename || selectedMedia?.altText || selectedImageId || 'Existing item image'}</span></div>
                            </div>
                          ) : (
                            <div className="universal-cms-item-image-preview"><div className="universal-cms-item-image-placeholder" aria-label={selectedImageId ? "Image unavailable" : "No item image"}>{selectedImageId ? "Unavailable" : "No image"}</div><div><strong>{selectedImageId ? "Image unavailable" : "No item image"}</strong><span>{selectedImageId || "No media relationship selected"}</span></div></div>
                          )}
                          <div className="universal-cms-item-image-actions">
                            <button type="button" onClick={() => setItemMediaPickerIndex(index)}>Choose from Media Library</button>
                            <label>{uploading ? "Uploading..." : "Upload Image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || editorSession?.role !== "useradmin"} onChange={(event) => uploadItemMedia(event, index)} /></label>
                            {selectedMedia ? <button type="button" className="universal-cms-remove-image" onClick={() => removeItemImage(index)}>Remove Image</button> : null}
                          </div>
                        </div>
                      )
                    })()}
                    <button type="button" onClick={() => moveItem(index, -1)} disabled={index === 0}>↑</button>
                    <button type="button" onClick={() => moveItem(index, 1)} disabled={index === activeRecord.items.length - 1}>↓</button>
                    <button type="button" onClick={() => updateActive({ items: activeRecord.items.filter((_entry, itemIndex) => itemIndex !== index) })}>Remove</button>
                    <button type="button" onClick={() => updateActive({ items: [...activeRecord.items, clone(activeRecord.items[index])] })}>Duplicate</button>
                  </div>
                ))}
                <button type="button" onClick={() => updateActive({ items: [...(activeRecord.items || []), { label: "", text: "", sortOrder: (activeRecord.items || []).length }] })}>Add item</button>
              </div> : null}

              <div className="universal-cms-preview">
                <div className="universal-cms-preview-tools"><strong>Preview</strong><div><button type="button" onClick={() => setPreviewWidth("mobile")}>Mobile</button><button type="button" onClick={() => setPreviewWidth("tablet")}>Tablet</button><button type="button" onClick={() => setPreviewWidth("desktop")}>Desktop</button></div></div>
                <div className={previewWidthClass}><h3>{activeRecord.title || "Untitled section"}</h3>{activeRecord.subtitle ? <p>{activeRecord.subtitle}</p> : null}{activeRecord.image ? <img src={typeof activeRecord.image === "object" ? activeRecord.image.url : media.find((item) => item.id === activeRecord.image)?.url} alt={activeRecord.imageAltOverride || "Preview"} /> : null}{(activeRecord.items || []).map((item, itemIndex) => { const itemMedia = findRepeatableItemMedia(item.image, media); const printProduct = identity?.siteKey === 'print' ? printProducts.find((product) => item.linkHref === `/print/${product.slug}`) || printProducts.find((product) => String(item.label || '').trim().toLowerCase() === String(product.name || '').trim().toLowerCase()) : null; const itemUrl = resolveRepeatableItemImageUrl(item, media, printProduct?.image || ''); return itemUrl ? <div className="universal-cms-repeatable-preview" key={`${item.id || itemIndex}`}><img data-cms-image="1" src={addMediaCacheBust(itemUrl, itemMedia?.updatedAt || itemMedia?.id || resolveRepeatableItemImageId(item.image) || itemIndex)} alt={itemMedia?.altText || itemMedia?.filename || item.label || "Repeatable item image"} /><span>{item.label || itemMedia?.filename}</span></div> : null })}</div>
              </div>

              {ownDraft ? <div className="universal-cms-revisions">
                <strong>Private draft · revision {ownDraft.revision}</strong>
                <span>Only you and useradmins can access this unpublished snapshot.</span>
                <button type="button" onClick={discardOwnDraft}>Discard private draft</button>
              </div> : null}

              {editorSession?.role === "useradmin" && activeWorkflow.drafts.filter((draft) => String(draft.ownerId) !== String(editorSession.user?.id)).length ? (
                <div className="universal-cms-revisions">
                  <strong>Drafts awaiting admin review</strong>
                  {activeWorkflow.drafts.filter((draft) => String(draft.ownerId) !== String(editorSession.user?.id)).map((draft) => (
                    <div key={draft.id}>
                      <span>{draft.ownerEmail || "Expert"} · revision {draft.revision} · {draft.snapshot?.title || draft.snapshot?.sectionKey || "Untitled section"}</span>
                      <button type="button" onClick={() => publishReviewedDraft(draft)}>Publish reviewed draft</button>
                      <button type="button" onClick={() => discardReviewedDraft(draft)}>Discard</button>
                    </div>
                  ))}
                </div>
              ) : null}

              {activeWorkflow.versions.length ? (
                <div className="universal-cms-revisions">
                  <strong>Complete published version history</strong>
                  {activeWorkflow.versions.slice().sort((a, b) => Number(b.version) - Number(a.version)).map((version) => (
                    <details key={version.id}>
                      <summary>Version {version.version} · {version.source || "published"} · {version.publishedAt || version.createdAt || "Saved"}</summary>
                      <pre>{JSON.stringify(version.snapshot, null, 2)}</pre>
                      {editorSession?.role === "useradmin" ? <button type="button" onClick={() => rollbackVersion(version)}>Restore as new published version</button> : null}
                    </details>
                  ))}
                </div>
              ) : null}

              {activeWorkflow.legacyRevisions.length ? (
                <div className="universal-cms-revisions">
                  <strong>Legacy snapshots (partial; not rollback versions)</strong>
                  <span>{activeWorkflow.legacyRevisions.length} older snapshot(s) are retained for reference. They are not represented as complete product/page versions.</span>
                </div>
              ) : null}

            </>
          ) : null}
          </div>
          <div className="universal-cms-actions"><button type="button" disabled={!editorReady || uploading} onClick={() => save("draft")}>Save Private Draft</button><button type="button" className="publish" disabled={!editorReady || uploading || editorSession?.role !== "useradmin" || Boolean(sourceContract?.requiresReview && activeRecord.sourceOverlay && activeRecord.sourceOverlay.reviewAcknowledged !== true) || Boolean(sourceContract?.requiresMetadataReview && activeRecord.sourceOverlay && activeRecord.sourceOverlay.metadataReviewAcknowledged !== true)} onClick={() => save("published")}>Publish</button></div>
        </aside>
      )}

      {itemMediaPickerIndex !== null ? (
        <div className="universal-cms-item-media-overlay" role="dialog" aria-modal="true" aria-label="Choose repeatable item image">
          <div className="universal-cms-item-media-shell">
            <div className="universal-cms-item-media-head">
              <div><strong>Choose from Media Library</strong><span>Shared PublicMedia collection</span></div>
              <button type="button" onClick={() => setItemMediaPickerIndex(null)} aria-label="Close media library">Close (X)</button>
            </div>
            <div className="universal-cms-item-media-grid">
              {media.map((mediaItem) => {
                const currentImage = activeRecord.items?.[itemMediaPickerIndex]?.image
                const resolvedMedia = findRepeatableItemMedia(currentImage, media)
                const selected = resolvedMedia?.id
                  ? String(resolvedMedia.id) === String(mediaItem.id)
                  : String(resolveRepeatableItemImageId(currentImage)) === String(mediaItem.id)
                return (
                  <button type="button" key={mediaItem.id} className={selected ? "selected" : ""} onClick={() => {
                    const items = [...(activeRecord.items || [])]
                    items[itemMediaPickerIndex] = { ...items[itemMediaPickerIndex], image: mediaItem.id }
                    updateActive({ items })
                    setItemMediaPickerIndex(null)
                    setMessage("Item image selected.")
                  }}>
                    <img data-cms-image="1" src={addMediaCacheBust(resolveRepeatableItemImageUrl({ image: mediaItem.id }, [mediaItem]), mediaItem.updatedAt || mediaItem.id)} alt={mediaItem.altText || mediaItem.filename || "Media"} />
                    <span>{mediaItem.filename || mediaItem.altText || mediaItem.id}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}

      {directEditing.active && panelMinimized ? (
        <>
          {panelMinimized ? <button type="button" className="universal-inline-reopen" onClick={() => setPanelMinimized(false)}>Reopen Visual Editor</button> : null}
          <input
            ref={directEditing.fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            hidden
            onChange={directEditing.uploadImage}
          />
          <div className="universal-inline-status" role="status" aria-live="polite">
            <strong>{directEditing.saveStatus}</strong>
            {directEditing.saveError ? <span>{directEditing.saveError}</span> : null}
          </div>
          {directEditing.toolbar ? (
            <div
              className="universal-inline-toolbar"
              style={{ left: directEditing.toolbar.left, top: directEditing.toolbar.top }}
              role="toolbar"
              aria-label="Inline page editing"
            >
              {directEditing.toolbar.kind === "image" ? (
                <span>{directEditing.toolbar.label}</span>
              ) : (
                <label>{directEditing.toolbar.label}
                  <input
                    aria-label={directEditing.toolbar.label}
                    value={directEditing.toolbar.value || ""}
                    onChange={(event) => directEditing.editSelectedValue(event.target.value)}
                  />
                </label>
              )}
              {directEditing.toolbar.lockedHref ? (
                <span className="universal-inline-locked">URL locked: {directEditing.toolbar.lockedHref === true ? "existing destination" : directEditing.toolbar.lockedHref}</span>
              ) : null}
              {directEditing.toolbar.kind === "image" ? (
                <button type="button" onClick={directEditing.chooseImage}>Replace PublicMedia</button>
              ) : null}
              <button type="button" onClick={() => openPageAi(directEditing.toolbar)}>AI Assistant</button>
              <button type="button" onClick={directEditing.discard}>Discard draft</button>
            </div>
          ) : null}
        </>
      ) : null}

      {previewOpen ? (
        <div className="universal-cms-preview-overlay" role="dialog" aria-modal="true" aria-label="Draft preview">
          <div className={`universal-cms-preview-shell ${previewWidthClass}`}>
            <div className="universal-cms-preview-head">
              <div><strong>Draft Preview</strong><span>Unsaved changes only; nothing is published</span></div>
              <div className="universal-cms-preview-modal-tools">
                <button type="button" onClick={() => setPreviewWidth("mobile")}>390px</button>
                <button type="button" onClick={() => setPreviewWidth("tablet")}>768px</button>
                <button type="button" onClick={() => setPreviewWidth("desktop")}>Desktop</button>
                <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Close preview">Close Preview (X)</button>
              </div>
            </div>
            <iframe
              ref={previewIframeRef}
              title="AheadTerra draft preview"
              sandbox={editorMode === "source" ? "allow-scripts" : undefined}
              src={editorMode === "source" ? undefined : `${identity?.pathname || "/"}?aheadterraPreviewNonce=${encodeURIComponent(previewNonce)}`}
              srcDoc={editorMode === "source"
                ? sourceOverlayPreviewDocument({
                    ...activeRecord,
                    _previewMediaLookup: Object.fromEntries(media.map((mediaItem) => [String(mediaItem.id), mediaItem.url || mediaItem.sizes?.thumbnail?.url || ""])),
                    _previewLocalImageLookup: Object.fromEntries((pageValues.current[activeKey]?.visualNodes || []).filter((node) => node.kind === "image" && node.imageSrc).map((node) => [node.bindingKey, node.imageSrc])),
                  }, previewNonce)
                : undefined}
              onLoad={editorMode === "source" ? undefined : () => previewIframeRef.current?.contentWindow?.postMessage({ type: "aheadterra-cms-preview", nonce: previewNonce, record: { ...activeRecord, status: "draft", _previewMediaLookup: Object.fromEntries(media.map((mediaItem) => [String(mediaItem.id), mediaItem.url || mediaItem.sizes?.thumbnail?.url || ""])) } }, "*")}
            />
          </div>
        </div>
      ) : null}

      {pageAiOpen ? (
        <PageAiAssistant
          identity={identity}
          token={token}
          sectionKey={pageAiContext?.sectionKey || activeKey}
          record={records[pageAiContext?.sectionKey || activeKey] || activeRecord}
          selected={pageAiContext?.selected || null}
          media={media}
          onUploadImage={uploadPageAiImage}
          onAccept={acceptPageAiProposal}
          onClose={() => setPageAiOpen(false)}
        />
      ) : null}

      <style jsx global>{`
        .universal-cms-mode-switch{display:flex;gap:6px;margin:0 0 10px}
        .universal-cms-mode-switch button.active{background:#0f172a;color:#fff}
        .universal-cms-source-editor{border:1px solid #334155;border-radius:12px;overflow:hidden;background:#0f172a;color:#e2e8f0;margin-bottom:12px}
        .universal-cms-source-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-bottom:1px solid #334155}
        .universal-cms-source-head span{display:block;color:#94a3b8;font-size:11px;margin-top:3px}
        .universal-cms-code-actions{display:flex;flex-wrap:wrap;gap:6px}.universal-cms-code-actions button{color:#e2e8f0!important;background:#1e293b!important;border-color:#475569!important}
        .universal-cms-code-editor{position:relative;min-height:420px;font:13px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}
        .universal-cms-code-editor pre,.universal-cms-code-editor textarea{position:absolute;inset:0;margin:0;padding:14px;border:0;white-space:pre;overflow:auto;box-sizing:border-box;font:inherit}
        .universal-cms-code-editor pre{color:#e2e8f0;background:#0f172a;pointer-events:none}
        .universal-cms-code-editor textarea{resize:none;color:transparent;background:transparent;caret-color:#fff;outline:none;-webkit-text-fill-color:transparent}
        .universal-cms-code-tag{color:#7dd3fc}
        .universal-cms-code-readonly{color:#fbbf24}
        .universal-cms-source-legend{display:flex;gap:16px}
        .universal-cms-source-legend span:first-child{color:#7dd3fc}
        .universal-cms-source-legend span:last-child{color:#fbbf24}
        .universal-cms-body.source-mode>:not(.source-panel){display:none!important}
        .universal-cms-body.source-mode>.universal-cms-revisions{display:flex!important}
        .universal-cms-source-help{padding:0 12px 12px;margin:0;color:#cbd5e1;font-size:12px}
        .universal-code-drawer{border-top:1px solid #334155;background:#111827;padding:12px}.universal-code-drawer-head strong,.universal-code-drawer-head span{display:block}.universal-code-drawer-head span{color:#94a3b8;font-size:11px;margin-top:3px}.universal-code-drawer-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0}.universal-code-drawer-tabs button{white-space:nowrap;color:#cbd5e1!important;background:#1e293b!important;border-color:#475569!important}.universal-code-drawer-tabs button.active{color:#fff!important;background:#2563eb!important;border-color:#2563eb!important}.universal-code-drawer-input{display:block;width:100%;min-height:220px;resize:vertical;box-sizing:border-box;border:1px solid #475569!important;border-radius:8px;background:#020617!important;color:#e2e8f0!important;font:13px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace!important;padding:12px!important}.universal-code-drawer-note,.universal-code-drawer-warning{margin:8px 0 0;color:#cbd5e1;font-size:12px}.universal-code-drawer-warning{color:#fbbf24}@media(max-width:700px){.universal-cms-source-head{align-items:flex-start;flex-direction:column}.universal-cms-code-actions{width:100%}.universal-cms-code-actions button{flex:1}.universal-cms-code-editor{min-height:52vh}.universal-code-drawer-input{min-height:34vh}}
        .universal-code-scope-manager{margin-top:14px;border-top:1px solid #334155;padding-top:14px}.universal-code-scope-head strong,.universal-code-scope-head span{display:block}.universal-code-scope-head span{color:#94a3b8;font-size:11px;margin-top:3px}.universal-code-scope-inheritance{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.universal-code-scope-inheritance span{border:1px solid #475569;border-radius:999px;padding:4px 8px;color:#cbd5e1;font-size:11px}.universal-code-scope-inheritance span.active{background:#1d4ed8;border-color:#3b82f6;color:#fff}.universal-code-scope-manager label{color:#e2e8f0}.universal-code-scope-manager select,.universal-code-scope-manager textarea{background:#020617;color:#e2e8f0;border-color:#475569!important}.universal-code-effective{background:#020617;border:1px solid #334155;border-radius:8px;padding:10px;margin:12px 0}.universal-code-effective strong,.universal-code-effective small{display:block}.universal-code-effective small{color:#94a3b8;margin-top:3px}.universal-code-effective pre{max-height:180px;overflow:auto;margin:8px 0 0;white-space:pre-wrap;color:#bae6fd;font:11px/1.45 ui-monospace,Consolas,monospace}
        .universal-cms-preview-modal-tools{display:flex;gap:6px}
        .universal-cms-preview-shell.preview-mobile iframe{width:390px;max-width:100%;align-self:center}
        .universal-cms-preview-shell.preview-tablet iframe{width:768px;max-width:100%;align-self:center}
        .universal-cms-source-review{display:flex;gap:8px;align-items:flex-start;padding:0 12px 12px;color:#fde68a;font-size:12px}
        .universal-cms-page-inventory{border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin-bottom:12px}
        .universal-cms-page-inventory summary{cursor:pointer;font-weight:700}
        .universal-cms-page-inventory p,.universal-cms-source{font-size:12px;color:#475569}
        .universal-cms-page-inventory-list{display:grid;gap:8px;max-height:360px;overflow:auto}
        .universal-cms-page-inventory-list>div{display:grid;gap:3px;border-bottom:1px solid #e2e8f0;padding:5px;font-size:12px;overflow-wrap:anywhere}
        .universal-cms-page-inventory-list img{width:96px;height:72px;object-fit:contain}
        .universal-cms-edit{position:fixed;right:16px;bottom:16px;z-index:10050;border:0;border-radius:999px;background:#0f172a;color:white;padding:12px 18px;font-weight:800;box-shadow:0 10px 30px rgba(15,23,42,.25);cursor:pointer}
        .aheadterra-inline-editable,.aheadterra-inline-image{outline:1px dashed #2563eb!important;outline-offset:3px!important;cursor:text}
        .aheadterra-inline-editable:focus{outline:2px solid #2563eb!important;background:rgba(219,234,254,.35)!important}
        .aheadterra-inline-image{cursor:pointer}
        .universal-inline-status{position:fixed;left:16px;bottom:18px;z-index:10070;display:flex;flex-direction:column;gap:3px;max-width:min(420px,calc(100vw - 32px));padding:8px 11px;border-radius:9px;background:#0f172a;color:#fff;box-shadow:0 8px 24px rgba(15,23,42,.25);font-size:12px}
        .universal-inline-status span{color:#fecaca}
        .universal-inline-toolbar{position:absolute;z-index:10080;display:flex;align-items:center;gap:7px;max-width:min(560px,calc(100vw - 20px));padding:7px;background:#fff;color:#0f172a;border:1px solid #94a3b8;border-radius:9px;box-shadow:0 10px 30px rgba(15,23,42,.22);font-size:11px}
        .universal-inline-toolbar button{border:1px solid #cbd5e1;border-radius:7px;padding:5px 7px;background:#f8fafc;cursor:pointer}
        .universal-inline-toolbar label{display:flex;flex-direction:column;gap:3px;font-weight:800;min-width:190px}.universal-inline-toolbar input{box-sizing:border-box;width:100%;border:1px solid #94a3b8;border-radius:6px;background:#fff;color:#0f172a;padding:6px 8px;font:inherit}.universal-inline-locked{color:#9a3412;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .universal-page-ai-overlay{position:fixed;inset:0;z-index:10090;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.78)}
        .universal-page-ai-shell{width:min(920px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;border-radius:14px;background:#fff;color:#0f172a;box-shadow:0 30px 90px rgba(0,0,0,.35)}
        .universal-page-ai-shell header{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-bottom:1px solid #e2e8f0;background:#fff}.universal-page-ai-shell header span{display:block;color:#64748b;font-size:12px}.universal-page-ai-shell header button,.universal-page-ai-actions button{border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:8px 10px;cursor:pointer}
        .universal-page-ai-config,.universal-page-ai-proposal{padding:16px}.universal-page-ai-config{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:12px;border-bottom:1px solid #e2e8f0}.universal-page-ai-config label{display:grid;gap:5px;font-weight:700}.universal-page-ai-config select,.universal-page-ai-config textarea{box-sizing:border-box;width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:9px;color:#0f172a}.universal-page-ai-generate{grid-column:1/-1;border:0;border-radius:8px;background:#0e7490;color:#fff;padding:10px 14px;cursor:pointer;font-weight:800}
        .universal-page-ai-proposal{line-height:1.6}.universal-page-ai-proposal article{border:1px solid #e2e8f0;border-radius:10px;padding:12px}.universal-page-ai-proposal dl{display:grid;grid-template-columns:120px 1fr;gap:5px 12px}.universal-page-ai-proposal dt{font-weight:800}.universal-page-ai-proposal dd{margin:0}.universal-page-ai-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}.universal-page-ai-accept{border-color:#16a34a!important;background:#16a34a!important;color:#fff!important;font-weight:800}
        .universal-page-ai-section-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.universal-page-ai-section-items section{border:1px solid #cbd5e1;border-radius:8px;padding:9px}.universal-page-ai-images{margin-top:14px;border-top:1px solid #e2e8f0;padding-top:12px}.universal-page-ai-media-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-height:260px;overflow-y:auto}.universal-page-ai-media-grid button{min-width:0;border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:5px;cursor:pointer}.universal-page-ai-media-grid button.selected{border:3px solid #2563eb}.universal-page-ai-media-grid img{width:100%;height:80px;object-fit:cover;border-radius:5px}.universal-page-ai-media-grid span{display:block;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.universal-page-ai-upload{display:inline-flex;align-items:center;margin-top:10px;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;cursor:pointer}.universal-page-ai-upload input{display:none}.universal-page-ai-selected{display:block;margin-top:8px;color:#166534;font-weight:700}
        .universal-inline-reopen{position:fixed;right:16px;top:16px;z-index:10070;border:1px solid #334155;border-radius:999px;background:#0f172a;color:#fff;padding:10px 14px;font-weight:800;box-shadow:0 8px 24px rgba(15,23,42,.25)}
        .universal-cms-panel{position:fixed;right:12px;top:12px;bottom:12px;z-index:10050;width:min(560px,calc(100vw - 24px));overflow-y:auto;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 24px 70px rgba(15,23,42,.28);padding:16px}
        .universal-cms-panel-minimized{display:none!important}
        .universal-cms-panel input,.universal-cms-panel textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:9px 10px;margin-top:5px}.universal-cms-panel label{display:block;font-weight:700;margin:10px 0}.universal-cms-head,.universal-cms-actions,.universal-cms-preview-tools{display:flex;align-items:center;justify-content:space-between;gap:8px}.universal-cms-head span{display:block;color:#64748b;font-size:12px}.universal-cms-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0}.universal-cms-panel button{border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 10px;cursor:pointer}.universal-cms-tabs button.active{background:#0f172a;color:white}.universal-cms-history{align-items:center}.universal-cms-preview-button{background:#2563eb!important;color:white!important;border-color:#2563eb!important;font-weight:800}.universal-cms-close{color:#991b1b!important;border-color:#fecaca!important}.universal-cms-preview-overlay{position:fixed;inset:0;z-index:10060;background:rgba(15,23,42,.78);display:grid;place-items:center;padding:16px}.universal-cms-preview-shell{width:min(1280px,calc(100vw - 32px));height:min(860px,calc(100vh - 32px));background:white;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 30px 90px rgba(0,0,0,.35)}.universal-cms-preview-head{height:58px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 14px;border-bottom:1px solid #e2e8f0}.universal-cms-preview-head span{display:block;color:#64748b;font-size:12px;margin-top:2px}.universal-cms-preview-shell iframe{border:0;width:100%;flex:1;background:white}@media(max-width:700px){.universal-cms-history{flex-wrap:wrap;justify-content:flex-end}.universal-cms-preview-overlay{padding:8px}.universal-cms-preview-shell{width:calc(100vw - 16px);height:calc(100vh - 16px)}}.universal-cms-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.universal-cms-check{display:flex!important;align-items:center;gap:8px}.universal-cms-check input{width:auto;margin:0}.universal-cms-success{background:#dcfce7;color:#166534;padding:9px;border-radius:8px;margin:8px 0}.universal-cms-error{background:#fee2e2;color:#991b1b;padding:9px;border-radius:8px;margin:8px 0}.universal-cms-media-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-height:220px;overflow-y:auto}.universal-cms-media-grid button{padding:5px;min-width:0}.universal-cms-media-grid button.selected{border:3px solid #2563eb}.universal-cms-media-grid img{width:100%;height:70px;object-fit:cover;border-radius:5px}.universal-cms-media-grid span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.universal-cms-item{display:grid;grid-template-columns:minmax(90px,.7fr) 1fr auto auto auto auto;gap:5px;margin:8px 0}.universal-cms-item-image{display:flex;flex-direction:column;gap:6px;min-width:180px}.universal-cms-item-image-preview{display:flex;align-items:center;gap:8px}.universal-cms-item-image-preview img{width:72px;height:72px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1}.universal-cms-item-image-preview div{min-width:0}.universal-cms-item-image-preview strong,.universal-cms-item-image-preview span{display:block}.universal-cms-item-image-preview span{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#64748b}.universal-cms-item-image-actions{display:flex;flex-wrap:wrap;gap:5px}.universal-cms-item-image-actions label{margin:0!important;display:inline-flex!important;align-items:center;cursor:pointer;border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 10px;font-size:13px}.universal-cms-item-image-actions label input{display:none}.universal-cms-remove-image{color:#991b1b!important;border-color:#fecaca!important}.universal-cms-item-media-overlay{position:fixed;inset:0;z-index:10070;background:rgba(15,23,42,.78);display:grid;place-items:center;padding:16px}.universal-cms-item-media-shell{width:min(760px,calc(100vw - 32px));max-height:min(720px,calc(100vh - 32px));overflow:hidden;background:white;border-radius:12px;display:flex;flex-direction:column}.universal-cms-item-media-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #e2e8f0}.universal-cms-item-media-head span{display:block;color:#64748b;font-size:12px}.universal-cms-item-media-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:14px;overflow-y:auto}.universal-cms-item-media-grid button{min-width:0!important;padding:6px!important}.universal-cms-item-media-grid button.selected{border:3px solid #2563eb!important}.universal-cms-item-media-grid img{display:block;width:100%;height:120px;object-fit:cover;border-radius:5px}.universal-cms-item-media-grid span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;margin-top:6px}@media(max-width:700px){.universal-cms-item-image-actions{flex-direction:column}.universal-cms-item-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}.universal-cms-preview{border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin:12px 0}.universal-cms-preview .preview-mobile{max-width:375px}.universal-cms-preview .preview-tablet{max-width:768px}.universal-cms-preview .preview-desktop{max-width:100%}.universal-cms-preview img{max-width:100%;max-height:180px;object-fit:contain}.universal-cms-preview-tools button{margin-left:4px}.universal-cms-revisions{display:flex;flex-direction:column;gap:6px;margin:12px 0}.universal-cms-actions{position:sticky;bottom:-16px;background:white;padding:12px 0 4px}.universal-cms-actions button.publish{background:#16a34a;color:white;border-color:#16a34a}@media(max-width:700px){.universal-cms-grid{grid-template-columns:1fr}.universal-cms-media-grid{grid-template-columns:repeat(2,1fr)}.universal-cms-item{grid-template-columns:1fr 1fr}}
        .universal-cms-unavailable{position:fixed;right:16px;bottom:16px;z-index:10050;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#475569;padding:9px 12px;font-size:12px;font-weight:700;box-shadow:0 8px 24px rgba(15,23,42,.16)}
        .universal-cms-contract-conflicts{background:#fff7ed;color:#9a3412;border:1px solid #fdba74;border-radius:10px;padding:10px 12px;margin:10px 0}.universal-cms-contract-conflicts strong,.universal-cms-contract-conflicts span{display:block}.universal-cms-contract-conflicts p{margin:6px 0}.universal-cms-contract-conflicts span{font-size:12px}
        .universal-cms-visual-item{grid-template-columns:minmax(0,1fr)!important}.universal-cms-visual-item .universal-cms-item-image{min-width:0}
        .universal-cms-reusable-blocks-editor{border:1px solid #cbd5e1;border-radius:12px;padding:12px;margin:14px 0}.universal-cms-reusable-blocks-editor summary{font-weight:800;cursor:pointer}.universal-cms-block-editor{border:1px solid #cbd5e1;border-radius:10px;margin:12px 0;padding:12px}.universal-cms-block-editor legend{font-weight:800;padding:0 6px}.universal-cms-block-editor fieldset{border:1px dashed #cbd5e1;border-radius:8px;margin:10px 0;padding:10px}
        .universal-cms-panel button{color:#0f172a}.universal-cms-inline-edit-button{background:#0f172a!important;color:#fff!important;border-color:#0f172a!important;font-weight:800}
        .universal-cms-panel{position:fixed;left:50%;right:auto;top:50%;bottom:auto;z-index:10050;transform:translate(-50%,-50%);width:90vw;max-width:1400px;height:90vh;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;padding:0;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 24px 70px rgba(15,23,42,.28)}
        .universal-cms-head{flex:none;min-height:64px;padding:12px 16px;border-bottom:1px solid #e2e8f0}.universal-cms-tabs{flex:none;padding:0 16px}.universal-cms-success,.universal-cms-error{flex:none;margin-left:16px;margin-right:16px}.universal-cms-body{flex:1;min-height:0;overflow-y:auto;padding:16px}.universal-cms-actions{flex:none;position:static;bottom:auto;z-index:2;padding:12px 16px;border-top:1px solid #e2e8f0;margin:0;background:#fff}
        .universal-cms-item{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0;padding:12px;border:1px solid #e2e8f0;border-radius:10px}.universal-cms-item-image{grid-column:1/-1}.universal-cms-item-image-preview{align-items:flex-start}.universal-cms-item-image-preview img{width:96px;height:96px;object-fit:contain;background:#f8fafc}.universal-cms-item-image-placeholder{width:96px;height:96px;display:grid;place-items:center;object-fit:contain;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:8px;color:#64748b;font-size:12px;font-weight:800}.universal-cms-item-image-preview span{max-width:none}.universal-cms-item-media-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.universal-cms-item-media-shell{width:min(90vw,1400px);height:min(82vh,900px);max-height:82vh}.universal-cms-item-media-grid img{height:140px;object-fit:contain;background:#f8fafc}.universal-cms-media-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.universal-cms-media-grid img{height:96px;object-fit:contain;background:#f8fafc}
        @media(max-width:700px){.universal-page-ai-overlay{padding:0}.universal-page-ai-shell{width:100vw;height:100vh;max-height:none;border-radius:0}.universal-page-ai-config,.universal-page-ai-section-items{grid-template-columns:1fr}.universal-page-ai-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.universal-page-ai-actions{flex-direction:column}.universal-cms-panel{inset:0;transform:none;width:100vw;height:100vh;max-width:none;max-height:none;border-radius:0;border:0}.universal-cms-head{padding:10px}.universal-cms-history{max-width:70%;justify-content:flex-end}.universal-cms-body{padding:12px}.universal-cms-actions{padding:10px 12px}.universal-cms-item{grid-template-columns:1fr}.universal-cms-item-image{grid-column:auto}.universal-cms-item-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.universal-cms-item-media-shell{width:100vw;height:100vh;max-height:100vh;border-radius:0}.universal-cms-item-media-grid img{height:110px}.universal-cms-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      `}</style>
    </>,
    document.body
  )
}
