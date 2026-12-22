/** Resolve Payload's locale=all media fields without serializing a locale map. */
export function mediaAlt(value: unknown, locale: 'vi' | 'en') {
  if (typeof value === 'string') return value.trim()
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  const fields = value as Record<string, unknown>
  const text = (item: unknown) => typeof item === 'string' ? item.trim() : ''
  return text(fields[locale]) || text(fields[locale === 'vi' ? 'en' : 'vi'])
}

function siteOrigin() {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://vothienhien.com')
}

// Hosts that are this site, whatever NEXT_PUBLIC_SITE_URL says during a build.
const SITE_HOSTS = new Set(['vothienhien.com', 'www.vothienhien.com'])

export type SiteImageSource = {
  /** What the browser requests: a same-host path for this site's files. */
  src: string
  /** Absolute URL on the canonical domain, for Open Graph and JSON-LD. */
  absoluteSrc: string
  /** True for files served by the Worker (CMS media), which must skip /_next/image. */
  unoptimized: boolean
}

/**
 * Turn any image URL the site stores into one that loads on every host the
 * Worker answers on (workers.dev, the real domain, previews).
 *
 * The optimizer is the problem: given `https://vothienhien.com/api/media/...`
 * it fetches the real domain (which may not point at this Worker), and given
 * a relative `/api/...` path OpenNext looks it up in static assets only and
 * returns 404. So same-site API files become relative paths rendered without
 * the optimizer, and only files from /public keep going through /_next/image.
 */
export function siteImageSource(url: unknown): SiteImageSource | null {
  if (typeof url !== 'string' || !url.trim()) return null
  try {
    const origin = siteOrigin()
    const parsed = new URL(url.trim(), origin)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const sameSite = parsed.origin === origin.origin || SITE_HOSTS.has(parsed.hostname)
    if (!sameSite) {
      // Other hosts (for example the public R2 bucket) are requested directly.
      return { src: parsed.href, absoluteSrc: parsed.href, unoptimized: true }
    }
    const path = parsed.pathname + parsed.search
    return {
      src: path,
      absoluteSrc: new URL(path, origin).href,
      unoptimized: parsed.pathname.startsWith('/api/'),
    }
  } catch {
    return null
  }
}

export type CmsImage = SiteImageSource & { width: number; height: number; alt: string }

export function cmsImage(value: unknown, locale: 'vi' | 'en' = 'vi'): CmsImage | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const media = value as Record<string, unknown>
  if (typeof media.url !== 'string' || typeof media.mimeType !== 'string' ||
      !/^image\/(jpeg|png|webp|avif|gif)$/.test(media.mimeType)) return null
  if (typeof media.width !== 'number' || !Number.isSafeInteger(media.width) || media.width <= 0 ||
      typeof media.height !== 'number' || !Number.isSafeInteger(media.height) || media.height <= 0) return null
  const source = siteImageSource(media.url)
  // Only this site's Payload uploads (a same-host path) are trusted as CMS images.
  if (!source || !source.src.startsWith('/api/media/file/')) return null
  return { ...source, width: media.width, height: media.height, alt: mediaAlt(media.alt, locale) }
}
