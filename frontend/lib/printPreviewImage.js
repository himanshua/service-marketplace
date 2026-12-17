export function watchPrintPreviewImage(image, onLoad, onError) {
  image.addEventListener("load", onLoad)
  image.addEventListener("error", onError)
  if (image.complete) {
    if (image.naturalWidth > 0) onLoad()
    else onError()
  }
  return () => {
    image.removeEventListener("load", onLoad)
    image.removeEventListener("error", onError)
  }
}
