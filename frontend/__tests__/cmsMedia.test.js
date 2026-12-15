/* import {
  buildPublicMediaQuery,
  fetchCmsPublicMedia,
  getCmsPublicImage,
  isAllowedCmsImageMimeType,
  isSafePayloadPublicMediaUrl,
  resolveCmsPublicImage,
} from "../lib/cmsMedia"; */

const validDocument = {
  filename: "Ganesha.png",
  mimeType: "image/png",
  url: "https://cms.aheadterra.com/api/public-media/file/Ganesha.png",
  siteKey: "aheadterra",
};

describe.skip("Duplicate CMS media Jest suite; covered by cmsMedia.test.mjs", () => {
  test("accepts supported Payload public file URLs", () => {
    expect(isSafePayloadPublicMediaUrl(validDocument.url)).toBe(true);
    expect(isSafePayloadPublicMediaUrl("/api/public-media/file/travel/Ganesha.png")).toBe(true);
  });

  test("rejects private, external, traversal and malformed URLs", () => {
    expect(isSafePayloadPublicMediaUrl("https://evil.example/file.png")).toBe(false);
    expect(isSafePayloadPublicMediaUrl("https://cms.aheadterra.com/api/public-media/file/aheadterra/media/private/test.png")).toBe(false);
    expect(isSafePayloadPublicMediaUrl("https://cms.aheadterra.com/api/public-media/file/../test.png")).toBe(false);
    expect(isSafePayloadPublicMediaUrl("https://cms.aheadterra.com/api/public-media/file/travel%2F..%2Ftest.png")).toBe(false);
    expect(isSafePayloadPublicMediaUrl("https://cms.aheadterra.com/api/public-media/file/test.png?prefix=aheadterra/media/private")).toBe(false);
  });

  test("accepts only JPEG PNG WebP and AVIF MIME types", () => {
    expect(isAllowedCmsImageMimeType("image/jpeg")).toBe(true);
    expect(isAllowedCmsImageMimeType("image/png")).toBe(true);
    expect(isAllowedCmsImageMimeType("image/webp")).toBe(true);
    expect(isAllowedCmsImageMimeType("image/avif")).toBe(true);
    expect(isAllowedCmsImageMimeType("image/svg+xml")).toBe(false);
    expect(isAllowedCmsImageMimeType("application/pdf")).toBe(false);
  });

  test("builds Payload siteKey filtering and pagination query", () => {
    const query = buildPublicMediaQuery({ siteKey: "aheadterra", page: 3, limit: 50 });
    expect(query).toContain("page=3");
    expect(query).toContain("limit=50");
    expect(query).toContain("pagination=true");
    expect(query).toContain("where%5BsiteKey%5D%5Bequals%5D=aheadterra");
  });

  test("paginates through all public-media pages", async () => {
    const calls = [];
    const fetchImpl = async (url) => {
      calls.push(url);
      if (url.includes("page=1")) {
        return {
          ok: true,
          json: async () => ({
            docs: [validDocument],
            hasNextPage: true,
            nextPage: 2,
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          docs: [{ ...validDocument, filename: "Second.png", url: "https://cms.aheadterra.com/api/public-media/file/Second.png" }],
          hasNextPage: false,
          nextPage: null,
        }),
      };
    };

    const documents = await fetchCmsPublicMedia({ siteKey: "aheadterra", fetchImpl });
    expect(documents).toHaveLength(2);
    expect(calls).toHaveLength(2);
  });

  test("uses fallback for missing, invalid or unavailable media", async () => {
    expect(resolveCmsPublicImage({ documents: [], fallbackSrc: "/images/fallback.jpg" })).toBe("/images/fallback.jpg");
    expect(resolveCmsPublicImage({
      documents: [{ ...validDocument, mimeType: "image/svg+xml" }],
      fallbackSrc: "/images/fallback.jpg",
    })).toBe("/images/fallback.jpg");

    const unavailable = await getCmsPublicImage({
      fallbackSrc: "/images/fallback.jpg",
      fetchImpl: async () => ({ ok: false }),
    });
    expect(unavailable).toBe("/images/fallback.jpg");
  });

  test("handles malformed CMS responses and network failures gracefully", async () => {
    const malformed = await fetchCmsPublicMedia({
      fetchImpl: async () => ({ ok: true, json: async () => ({ docs: null }) }),
    });
    expect(malformed).toEqual([]);

    const networkFailure = await fetchCmsPublicMedia({
      fetchImpl: async () => { throw new Error("network unavailable"); },
    });
    expect(networkFailure).toEqual([]);
  });
});
