import { getCmsPublicImage, normalizeLocalFallbackSrc } from "../../lib/cmsMedia";

export default async function CmsPublicImage({
  siteKey,
  filename,
  fallbackSrc,
  alt = "",
  width,
  height,
  loading = "lazy",
  fetchPriority = "auto",
  objectFit = "cover",
  className,
  style,
  ...rest
}) {
  const fallback = normalizeLocalFallbackSrc(fallbackSrc);

  let src = fallback;

  try {
    src = await getCmsPublicImage({ siteKey, filename, fallbackSrc: fallback }) || fallback;
  } catch (_error) {
    src = fallback;
  }

  if (!src) return null;

  const imageStyle = {
    ...(style || {}),
    objectFit,
  };

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      className={className}
      style={imageStyle}
      {...rest}
    />
  );
}
