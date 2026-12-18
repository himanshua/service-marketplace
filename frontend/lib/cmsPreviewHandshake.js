export function isPreviewReadyMessage(event, frameWindow, origin, pathname) {
  return Boolean(frameWindow)
    && event.origin === origin
    && event.source === frameWindow
    && event.data?.type === 'aheadterra-cms-preview-ready'
    && event.data?.pathname === pathname
}
