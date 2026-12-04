"use client";

import { usePathname } from "next/navigation";
import Image from "next/image";
import { HOME_ASSETS } from "@/lib/home-assets";
import styles from "./BackgroundIngredients.module.css";

interface Piece {
  src: string;
  /** Real intrinsic size of the file, so the box is reserved before it loads. */
  w: number;
  h: number;
  side: "left" | "right";
  top: string;
  size: number;
  rotate: number;
}

// Scattered along both page edges. Static: no animation, no blur/filter, so
// it costs one cheap fixed layer (see black-screen-fix.patch for why).
const PIECES: Piece[] = [
  { src: HOME_ASSETS.basil, w: 1250, h: 599, side: "left", top: "6%", size: 150, rotate: -20 },
  { src: HOME_ASSETS.chili, w: 4096, h: 4096, side: "left", top: "38%", size: 130, rotate: 25 },
  { src: HOME_ASSETS.peppercorns, w: 3340, h: 3312, side: "left", top: "70%", size: 120, rotate: 0 },
  { src: HOME_ASSETS.chili, w: 4096, h: 4096, side: "right", top: "12%", size: 130, rotate: -35 },
  { src: HOME_ASSETS.basil, w: 1250, h: 599, side: "right", top: "48%", size: 150, rotate: 30 },
  { src: HOME_ASSETS.peppercorns, w: 3340, h: 3312, side: "right", top: "78%", size: 120, rotate: 15 },
];

export default function BackgroundIngredients() {
  const pathname = usePathname();
  // The two edge decorations belong to the homepage only: not the menu,
  // not any other page.
  if (pathname !== "/") return null;

  return (
    <div className={styles.layer} aria-hidden="true">
      {PIECES.map((piece, i) => (
        <span
          key={`${piece.side}-${i}`}
          className={styles.piece}
          style={{
            top: piece.top,
            [piece.side]: "-2%",
            width: `clamp(${Math.round(piece.size * 0.6)}px, ${piece.size / 14}vw, ${piece.size}px)`,
            // Reserve the real shape (not a square) so nothing resizes, and
            // the rotation pivot never moves, when the image arrives.
            aspectRatio: `${piece.w} / ${piece.h}`,
            transform: `rotate(${piece.rotate}deg)`,
          }}
        >
          <Image
            src={piece.src}
            alt=""
            width={piece.w}
            height={piece.h}
            sizes="170px"
            loading="eager"
            fetchPriority="low"
            style={{ width: "100%", height: "100%" }}
          />
        </span>
      ))}
    </div>
  );
}
