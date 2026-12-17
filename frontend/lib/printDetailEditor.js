import { resolveCmsPrintCatalog, resolvePrintDetailImage } from './websiteContent.js'

export function getPrintDetailEditorDefaults(product, catalog, hero, gallery) {
  const resolvedProduct = resolveCmsPrintCatalog([product], catalog)[0]
  return {
    title: hero?.title || resolvedProduct.cmsName,
    subtitle: hero?.subtitle || resolvedProduct.cmsDescription,
    imageUrl: resolvePrintDetailImage({
      catalogImageUrl: resolvedProduct.cmsMediaImageUrl,
      hero,
      gallery,
      fallbackImage: product.image,
    }),
  }
}
