'use client'

import Image, { type ImageProps } from 'next/image'
import { useState } from 'react'
import { siteImageSource } from '@/lib/cms-image'

type Props = Omit<ImageProps, 'src' | 'alt' | 'unoptimized' | 'onError'> & {
  /** Any stored image URL: a CMS upload (absolute or relative) or a /public path. */
  src?: string | null
  alt: string
  /** A /public image shown when `src` is missing or fails to load. */
  fallbackSrc: string
  fallbackAlt?: string
}

/**
 * next/image for URLs that may come from the CMS. Same-site uploads load from
 * the current host without the optimizer (see siteImageSource); a missing or
 * failing image swaps to a local fallback, and if that fails too the image is
 * removed so the frame shows its background instead of a broken icon.
 */
export default function SiteImage({ src, alt, fallbackSrc, fallbackAlt, ...rest }: Props) {
  const primary = siteImageSource(src)
  const fallback = siteImageSource(fallbackSrc)
  const [stage, setStage] = useState<'primary' | 'fallback' | 'none'>(primary ? 'primary' : 'fallback')
  const current = stage === 'primary' ? primary : stage === 'fallback' ? fallback : null
  if (!current) return null
  return (
    <Image
      {...rest}
      key={current.src}
      src={current.src}
      alt={stage === 'fallback' && fallbackAlt !== undefined ? fallbackAlt : alt}
      unoptimized={current.unoptimized}
      onError={() => setStage(stage === 'primary' ? 'fallback' : 'none')}
    />
  )
}
