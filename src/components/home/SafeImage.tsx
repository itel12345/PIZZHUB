"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";

type SafeImageProps = Omit<ImageProps, "onError"> & {
  /** Shown if `src` fails to load. Without it the image simply disappears. */
  fallbackSrc?: string;
};

/**
 * next/image that never shows a broken-image icon: a missing file (e.g. an
 * asset you have not dropped into public/img yet) falls back or vanishes.
 */
export default function SafeImage({ fallbackSrc, src, alt, ...rest }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  const current = failedSrc === src && fallbackSrc ? fallbackSrc : src;
  const hidden = failedSrc === src && !fallbackSrc;
  if (hidden) return null;
  return <Image {...rest} src={current} alt={alt} onError={() => setFailedSrc(src)} />;
}
