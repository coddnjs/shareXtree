"use client";

import type { OrnamentType, TreeTopper } from "@/lib/types";

export function OrnamentArtwork({
  type,
  className = "w-10 h-11",
  alt = "",
  tintColor,
}: {
  type: OrnamentType;
  className?: string;
  alt?: string;
  tintColor?: string;
}) {
  const src = `/images/ornaments/${type}.png`;

  if (!tintColor) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`${className} object-contain select-none pointer-events-none block`}
      />
    );
  }

  const maskStyle: React.CSSProperties = {
    maskImage: `url(${src})`,
    WebkitMaskImage: `url(${src})`,
    maskSize: "contain",
    WebkitMaskSize: "contain",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
  };

  return (
    <span
      className={`relative block ${className} select-none pointer-events-none`}
      style={{ isolation: "isolate" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="w-full h-full object-contain block"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          ...maskStyle,
          backgroundColor: tintColor,
          mixBlendMode: "color",
          opacity: 0.92,
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          ...maskStyle,
          backgroundColor: tintColor,
          mixBlendMode: "multiply",
          opacity: 0.28,
        }}
      />
    </span>
  );
}

export function TreeTopperArtwork({
  topper,
  topOffsetPct,
}: {
  topper: TreeTopper;
  topOffsetPct: number;
}) {
  if (topper === "none") return null;

  const src =
    topper === "star"
      ? "/images/ornaments/star-charm.png"
      : topper === "ribbon"
        ? "/images/ornaments/velvet-bow.png"
        : "/images/ornaments/snowflake.png";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      style={{ top: `${topOffsetPct}%` }}
      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-16 sm:w-16 sm:h-18 object-contain pointer-events-none select-none z-10 drop-shadow-[0_3px_8px_rgba(8,14,20,0.45)]"
    />
  );
}
