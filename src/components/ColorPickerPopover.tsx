"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";

interface ColorPickerPopoverProps {
  value: string; // current #rrggbb
  isCustomActive: boolean;
  size?: "sm" | "md";
  onChange: (hex: string) => void;
}

const CURATED_HEXES = [
  "#A33E3A",
  "#C86259",
  "#D98D82",
  "#E8B05C",
  "#D8B364",
  "#F2E6C9",
  "#FFFFFF",
  "#9DB4A0",
  "#3E6653",
  "#5E7E90",
  "#2F4858",
  "#9C6946",
];

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#d8b364";
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function ColorPickerPopover({
  value,
  isCustomActive,
  size = "md",
  onChange,
}: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const draggingSv = useRef(false);
  const draggingHue = useRef(false);

  const displayHex = useMemo(
    () => hsvToHex(hsv.h, hsv.s, hsv.v),
    [hsv.h, hsv.s, hsv.v]
  );

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  const openPopover = () => {
    if (!open) {
      setHsv(hexToHsv(value));
      setHexDraft(value.toUpperCase());
    }
    setOpen((prev) => !prev);
  };

  const pickSv = (clientX: number, clientY: number) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    const next = { h: hsv.h, s, v };
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    setHexDraft(hex.toUpperCase());
    onChange(hex);
  };

  const pickHue = (clientX: number) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect) return;
    const h = Math.max(0, Math.min(359.9, ((clientX - rect.left) / rect.width) * 360));
    const next = { h, s: hsv.s, v: hsv.v };
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    setHexDraft(hex.toUpperCase());
    onChange(hex);
  };

  const dimCls = size === "sm" ? "w-5 h-5" : "w-6 h-6";

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={openPopover}
        title="직접 색상 선택"
        aria-label="직접 색상 선택"
        className={`${dimCls} rounded-full cursor-pointer flex items-center justify-center border transition-transform active:scale-95 ${
          isCustomActive
            ? "border-white ring-2 ring-offset-1 ring-offset-[#161a1e] ring-white/70"
            : "border-white/35"
        }`}
        style={{
          background: isCustomActive
            ? value
            : "conic-gradient(#d9534f, #f0ad4e, #f7e479, #5cb85c, #5bc0de, #7b68ee, #d9534f)",
        }}
      >
        {!isCustomActive && (
          <Plus size={size === "sm" ? 10 : 12} strokeWidth={2.6} className="text-white drop-shadow" />
        )}
      </button>

      {open && (
        <div
          className="absolute bottom-9 right-0 z-[70] w-[236px] rounded-2xl p-3 bg-[#1a1f24]/96 backdrop-blur-xl border border-white/16 shadow-2xl space-y-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/85">색상 직접 선택</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="닫기"
              className="p-0.5 rounded-md text-white/55 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X size={13} strokeWidth={1.8} />
            </button>
          </div>

          {/* 2D Saturation / Brightness canvas */}
          <div
            ref={svRef}
            onPointerDown={(e) => {
              draggingSv.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              pickSv(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingSv.current) return;
              pickSv(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              draggingSv.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            className="relative w-full h-[132px] rounded-xl cursor-crosshair overflow-hidden touch-none border border-white/10"
            style={{
              backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
              backgroundImage:
                "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
            }}
          >
            <span
              className="pointer-events-none absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)] -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: displayHex,
              }}
            />
          </div>

          {/* Smooth Hue slider */}
          <div
            ref={hueRef}
            onPointerDown={(e) => {
              draggingHue.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              pickHue(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!draggingHue.current) return;
              pickHue(e.clientX);
            }}
            onPointerUp={(e) => {
              draggingHue.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            className="relative w-full h-3 rounded-full cursor-pointer touch-none border border-white/10"
            style={{
              background:
                "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)",
            }}
          >
            <span
              className="pointer-events-none absolute top-1/2 w-3.5 h-3.5 rounded-full bg-white border border-black/40 shadow -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${(hsv.h / 360) * 100}%` }}
            />
          </div>

          {/* Curated quick winter palette */}
          <div className="grid grid-cols-6 gap-1.5">
            {CURATED_HEXES.map((hex) => {
              const selected = displayHex.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setHsv(hexToHsv(hex));
                    setHexDraft(hex.toUpperCase());
                    onChange(hex.toLowerCase());
                  }}
                  title={hex}
                  className={`w-full aspect-square rounded-md border flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                    selected ? "border-white ring-1 ring-white/80" : "border-white/20"
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {selected && (
                    <Check
                      size={11}
                      strokeWidth={2.8}
                      className={
                        hex.toUpperCase() === "#FFFFFF" ||
                        hex.toUpperCase() === "#F2E6C9"
                          ? "text-[#25201a]"
                          : "text-white"
                      }
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Direct HEX input */}
          <div className="flex items-center gap-2 pt-0.5">
            <span
              className="w-6 h-6 rounded-md border border-white/20 shrink-0"
              style={{ backgroundColor: displayHex }}
            />
            <input
              type="text"
              maxLength={7}
              value={hexDraft}
              onChange={(e) => {
                const raw = e.target.value.startsWith("#")
                  ? e.target.value
                  : `#${e.target.value}`;
                setHexDraft(raw.toUpperCase());
                if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
                  setHsv(hexToHsv(raw));
                  onChange(raw.toLowerCase());
                }
              }}
              className="flex-1 bg-black/35 border border-white/15 rounded-lg px-2 py-1 text-xs font-mono text-white focus:outline-none focus:border-white/40"
              placeholder="#D8B364"
            />
          </div>
        </div>
      )}
    </div>
  );
}
