export function isPreviewReadyMessage(event, frameWindow, origin, pathname, nonce = '') {
  return Boolean(frameWindow)
    && (event.origin === origin || (event.origin === 'null' && nonce && event.data?.nonce === nonce))
    && event.source === frameWindow
    && event.data?.type === 'aheadterra-cms-preview-ready'
    && event.data?.pathname === pathname
    && (!nonce || event.data?.nonce === nonce)
}
