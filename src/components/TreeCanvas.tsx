"use client";

import { useMemo, useRef, useState } from "react";
import {
  clampCoords,
  getOrnamentStyleFilter,
  getTextFontFamily,
  isNearCanopyEdge,
  resolveItemColor,
  type ImageFrameStyle,
  type ItemColor,
  type OrnamentStyleId,
  type SceneMode,
  type TextFontId,
  type TextTagStyle,
  type TreeItem,
  type TreeTopper,
} from "@/lib/types";
import { OrnamentArtwork, TreeTopperArtwork } from "./OrnamentArtwork";

interface TreeCanvasProps {
  items: TreeItem[];
  selectedId: string | null;
  topper: TreeTopper;
  lightsOn: boolean;
  scene: SceneMode;
  ornamentStyle?: OrnamentStyleId;
  onSelect: (id: string | null) => void;
  onMoveCommit: (id: string, x: number, y: number) => void;
  onTransformCommit: (
    id: string,
    patch: { scale?: number; rotation?: number }
  ) => void;
  onTextEditCommit: (id: string, text: string) => void;
  onDropFromPalette?: (coords: { x: number; y: number }) => void;
  onDropImageFile?: (file: File, coords: { x: number; y: number }) => void;
}

const INK = "rgba(42, 31, 24, 0.25)";

export function TextTagVisual({
  text,
  textStyle = "paper",
  textFont = "batang",
  color = "ivory",
  customColor,
  isSelected = false,
  compact = false,
}: {
  text: string;
  textStyle?: TextTagStyle;
  textFont?: TextFontId;
  color?: ItemColor;
  customColor?: string;
  isSelected?: boolean;
  compact?: boolean;
}) {
  const spec = resolveItemColor(color, customColor);
  const label = text || "";
  const fontFamily = getTextFontFamily(textFont);

  // Use container-relative `cqw` units on the tree so text scales in exact lockstep with the tree on any screen size!
  const fontSize = compact
    ? textFont === "pen"
      ? "16px"
      : textFont === "gaegu"
        ? "14px"
        : "12px"
    : textStyle === "plain"
      ? textFont === "pen"
        ? "4.2cqw"
        : textFont === "gaegu"
          ? "3.5cqw"
          : "2.8cqw"
      : textFont === "pen"
        ? "3.4cqw"
        : textFont === "gaegu"
          ? "2.9cqw"
          : "2.3cqw";

  const padStyle = compact
    ? { padding: textStyle === "ribbon" ? "2px 10px" : "4px 10px" }
    : {
        padding:
          textStyle === "ribbon"
            ? "0.65cqw 2.4cqw"
            : textStyle === "plain"
              ? "0.35cqw 1cqw"
              : "0.8cqw 2.1cqw",
      };

  if (textStyle === "paper") {
    return (
      <div
        className={`relative rounded-md border font-bold whitespace-nowrap leading-tight shadow-[0_3px_10px_rgba(12,18,24,0.34)] ${
          isSelected
            ? "ring-2 ring-offset-2 ring-offset-transparent ring-[#E8C367]"
            : ""
        }`}
        style={{
          fontFamily,
          fontSize,
          ...padStyle,
          backgroundColor: spec.id === "ivory" ? "#F4EEE2" : spec.fill,
          color: spec.id === "ivory" ? "#2E2822" : spec.textOn,
          borderColor: INK,
        }}
      >
        <span
          className={`absolute ${
            compact ? "-top-2 h-2" : "-top-3 h-3"
          } left-1/2 -translate-x-1/2 w-[1px] bg-[#C8B288]/85`}
          aria-hidden="true"
        />
        <span
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#DFCA9A]"
          aria-hidden="true"
        />
        {label}
      </div>
    );
  }

  if (textStyle === "ribbon") {
    return (
      <div
        className={`relative font-medium whitespace-nowrap leading-tight shadow-[0_3px_8px_rgba(12,18,24,0.34)] rounded-sm ${
          isSelected ? "ring-2 ring-[#E8C367]" : ""
        }`}
        style={{
          fontFamily,
          fontSize,
          ...padStyle,
          background: `linear-gradient(135deg, ${spec.fill}, ${spec.deep})`,
          color: spec.textOn,
          clipPath:
            "polygon(0 0, 100% 0, calc(100% - 6px) 50%, 100% 100%, 0 100%, 6px 50%)",
        }}
      >
        {label}
      </div>
    );
  }

  if (textStyle === "wood") {
    return (
      <div
        className={`relative rounded-lg font-bold whitespace-nowrap leading-tight shadow-[0_3px_10px_rgba(12,18,24,0.34)] ${
          isSelected ? "ring-2 ring-[#E8C367]" : ""
        }`}
        style={{
          fontFamily,
          fontSize,
          ...padStyle,
          background:
            spec.id === "custom"
              ? `linear-gradient(145deg, ${spec.fill}, ${spec.deep})`
              : "linear-gradient(145deg, #A97A50, #7A5130)",
          color: spec.id === "custom" ? spec.textOn : "#F8F2E6",
        }}
      >
        {label}
      </div>
    );
  }

  const stickerColor =
    spec.id === "custom"
      ? spec.fill
      : spec.id === "ivory" || spec.id === "gold"
        ? spec.fill
        : spec.id === "cranberry"
          ? "#EBA09B"
          : spec.id === "sky"
            ? "#C4DBE6"
            : "#F5F1E8";

  return (
    <div
      className={`font-bold whitespace-nowrap leading-tight ${
        isSelected ? "ring-2 ring-[#E8C367] rounded" : ""
      }`}
      style={{
        fontFamily,
        fontSize,
        ...padStyle,
        color: stickerColor,
        textShadow: "0 1px 4px rgba(12, 18, 24, 0.72)",
      }}
    >
      {label}
    </div>
  );
}

export function ImageTagVisual({
  src,
  frame = "none",
  compact = false,
}: {
  src: string;
  frame?: ImageFrameStyle;
  compact?: boolean;
}) {
  if (frame === "circle") {
    return (
      <div className="relative flex flex-col items-center">
        <span
          aria-hidden="true"
          className={
            compact
              ? "w-2 h-1 rounded-t-sm bg-[#D8B364] border border-[#8E6826]/70 -mb-[1px] z-10"
              : "w-[2cqw] h-[0.9cqw] rounded-t-[0.3cqw] bg-[#D8B364] border border-[#8E6826]/70 -mb-[0.15cqw] z-10"
          }
        />
        <div
          className={
            compact
              ? "w-10 h-10 rounded-full overflow-hidden border-2 border-[#F4EEE2] bg-[#1e2933] shadow-md"
              : "w-[12.5cqw] h-[12.5cqw] rounded-full overflow-hidden border-[0.55cqw] border-[#F4EEE2] bg-[#1e2933] shadow-[0_4px_12px_rgba(12,18,24,0.44)]"
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt=""
            draggable={false}
            className="w-full h-full object-cover select-none pointer-events-none block"
          />
        </div>
      </div>
    );
  }

  if (frame === "polaroid") {
    return (
      <div
        className={
          compact
            ? "bg-[#F6F1E6] p-1 pb-2.5 rounded-[3px] shadow-md"
            : "bg-[#F6F1E6] p-[0.85cqw] pb-[2.6cqw] rounded-[0.5cqw] shadow-[0_4px_12px_rgba(12,18,24,0.44)]"
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          draggable={false}
          className={
            compact
              ? "w-9 h-8 object-cover rounded-[1px] select-none pointer-events-none block bg-[#25313c]"
              : "w-[11.5cqw] h-[10.8cqw] object-cover rounded-[0.25cqw] select-none pointer-events-none block bg-[#25313c]"
          }
        />
      </div>
    );
  }

  if (frame === "sticker") {
    return (
      <div
        className={
          compact
            ? "w-10 h-10 rounded-lg border-2 border-[#F8F4EC] overflow-hidden shadow-md bg-[#1e2933]"
            : "w-[12cqw] h-[12cqw] rounded-[1.2cqw] border-[0.6cqw] border-[#F8F4EC] overflow-hidden shadow-[0_4px_12px_rgba(12,18,24,0.42)] bg-[#1e2933]"
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          draggable={false}
          className="w-full h-full object-cover select-none pointer-events-none block"
        />
      </div>
    );
  }

  // "none" — raw image preserving transparency (great for PNG cutouts!)
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      className={
        compact
          ? "w-10 h-10 object-contain select-none pointer-events-none block drop-shadow-[0_2px_4px_rgba(8,14,22,0.38)]"
          : "max-w-[14cqw] max-h-[14cqw] w-auto h-auto object-contain select-none pointer-events-none block drop-shadow-[0_3px_7px_rgba(8,14,22,0.38)]"
      }
    />
  );
}

export function TreeCanvas({
  items,
  selectedId,
  topper,
  lightsOn,
  scene,
  ornamentStyle,
  onSelect,
  onMoveCommit,
  onTransformCommit,
  onTextEditCommit,
  onDropFromPalette,
  onDropImageFile,
}: TreeCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [dragState, setDragState] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    curX: number;
    curY: number;
  } | null>(null);

  const [resizeState, setResizeState] = useState<{
    id: string;
    centerX: number;
    centerY: number;
    startDist: number;
    origScale: number;
    curScale: number;
  } | null>(null);

  const [rotateState, setRotateState] = useState<{
    id: string;
    centerX: number;
    centerY: number;
    startAngle: number;
    origRotation: number;
    curRotation: number;
  } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");

  const clientToSvg = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 300, y: 400 };
    }
    return clampCoords(
      ((clientX - rect.left) / rect.width) * 600,
      ((clientY - rect.top) / rect.height) * 780
    );
  };

  const handlePointerDownItem = (
    e: React.PointerEvent<HTMLDivElement>,
    item: TreeItem
  ) => {
    if (editingId === item.id) return;
    e.stopPropagation();
    onSelect(item.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      id: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      curX: item.x,
      curY: item.y,
    });
  };

  const handlePointerMoveItem = (
    e: React.PointerEvent<HTMLDivElement>,
    item: TreeItem
  ) => {
    if (!dragState || dragState.id !== item.id) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((e.clientX - dragState.startClientX) / rect.width) * 600;
    const dy = ((e.clientY - dragState.startClientY) / rect.height) * 780;
    const clamped = clampCoords(dragState.origX + dx, dragState.origY + dy);
    setDragState((prev) =>
      prev ? { ...prev, curX: clamped.x, curY: clamped.y } : null
    );
  };

  const handlePointerUpItem = (
    e: React.PointerEvent<HTMLDivElement>,
    item: TreeItem
  ) => {
    if (!dragState || dragState.id !== item.id) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const movedDist = Math.hypot(
      dragState.curX - dragState.origX,
      dragState.curY - dragState.origY
    );
    const finalX = dragState.curX;
    const finalY = dragState.curY;
    setDragState(null);
    if (movedDist > 2) {
      onMoveCommit(item.id, finalX, finalY);
    }
  };

  const handlePointerDownResize = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: TreeItem
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerX = rect.left + (item.x / 600) * rect.width;
    const centerY = rect.top + (item.y / 780) * rect.height;
    const startDist = Math.max(
      12,
      Math.hypot(e.clientX - centerX, e.clientY - centerY)
    );
    e.currentTarget.setPointerCapture(e.pointerId);
    setResizeState({
      id: item.id,
      centerX,
      centerY,
      startDist,
      origScale: item.scale,
      curScale: item.scale,
    });
  };

  const handlePointerMoveResize = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!resizeState) return;
    e.stopPropagation();
    const dist = Math.max(
      8,
      Math.hypot(e.clientX - resizeState.centerX, e.clientY - resizeState.centerY)
    );
    const ratio = dist / resizeState.startDist;
    const nextScale = Math.max(
      0.4,
      Math.min(2.6, Number((resizeState.origScale * ratio).toFixed(2)))
    );
    setResizeState((prev) => (prev ? { ...prev, curScale: nextScale } : null));
  };

  const handlePointerUpResize = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: TreeItem
  ) => {
    if (!resizeState || resizeState.id !== item.id) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finalScale = resizeState.curScale;
    setResizeState(null);
    if (Math.abs(finalScale - item.scale) > 0.01) {
      onTransformCommit(item.id, { scale: finalScale });
    }
  };

  const handlePointerDownRotate = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: TreeItem
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerX = rect.left + (item.x / 600) * rect.width;
    const centerY = rect.top + (item.y / 780) * rect.height;
    const startAngle =
      (Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180) / Math.PI;
    e.currentTarget.setPointerCapture(e.pointerId);
    setRotateState({
      id: item.id,
      centerX,
      centerY,
      startAngle,
      origRotation: item.rotation,
      curRotation: item.rotation,
    });
  };

  const handlePointerMoveRotate = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!rotateState) return;
    e.stopPropagation();
    const angle =
      (Math.atan2(
        e.clientY - rotateState.centerY,
        e.clientX - rotateState.centerX
      ) *
        180) /
      Math.PI;
    let delta = angle - rotateState.startAngle;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    const nextRot = Math.max(
      -180,
      Math.min(180, Math.round(rotateState.origRotation + delta))
    );
    setRotateState((prev) => (prev ? { ...prev, curRotation: nextRot } : null));
  };

  const handlePointerUpRotate = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: TreeItem
  ) => {
    if (!rotateState || rotateState.id !== item.id) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finalRotation = rotateState.curRotation;
    setRotateState(null);
    if (finalRotation !== item.rotation) {
      onTransformCommit(item.id, { rotation: finalRotation });
    }
  };

  const commitInlineEdit = (id: string) => {
    const trimmed = editingValue.trim();
    if (trimmed) onTextEditCommit(id, trimmed);
    setEditingId(null);
  };

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.zIndex - b.zIndex),
    [items]
  );

  const topperTopPct = scene === "fireplace" ? 9 : 11.5;

  const bgImage =
    scene === "fireplace"
      ? "/images/tree-fireplace-wide.jpg"
      : "/images/tree-snow-wide.jpg";

  // Realistic scene-matched shadow & ambient lighting so ornaments feel hung inside the tree
  const isWarmLitObject = (it: TreeItem) =>
    it.kind === "object" &&
    (it.ornamentType === "candle" || it.ornamentType === "house");

  const objectFilter = (isDragging: boolean) => {
    const base = getOrnamentStyleFilter(ornamentStyle);
    if (isDragging) {
      return `${base === "none" ? "" : `${base} `}drop-shadow(0px 3px 6px rgba(8, 14, 22, 0.28))`;
    }
    return base;
  };

  const showEdgeGuide =
    dragState !== null && isNearCanopyEdge(dragState.curX, dragState.curY);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Native 16:9 full-bleed watercolor backdrop (ZERO stretch, ZERO blur, ZERO seam!) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={bgImage}
        alt={
          scene === "fireplace"
            ? "따뜻한 난롯가와 눈 내리는 창문이 있는 방의 장식 없는 손그림 크리스마스 트리"
            : "눈 쌓인 겨울 숲 한가운데 서 있는 장식 없는 손그림 크리스마스 트리"
        }
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-center block pointer-events-none transition-[filter] duration-300"
        style={{
          filter: lightsOn
            ? "brightness(1)"
            : "brightness(0.76) saturate(0.84)",
        }}
      />

      {/* Centered tree-anchored interactive coordinate frame (pins ornaments to the exact same branches on all screens!) */}
      <div
        ref={stageRef}
        onClick={() => {
          if (editingId) commitInlineEdit(editingId);
          onSelect(null);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const coords = clientToSvg(e.clientX, e.clientY);
          const droppedFile = e.dataTransfer.files?.[0];
          if (droppedFile && droppedFile.type.startsWith("image/") && onDropImageFile) {
            onDropImageFile(droppedFile, coords);
            return;
          }
          if (onDropFromPalette) onDropFromPalette(coords);
        }}
        className="relative z-10 h-full aspect-[3/4] max-w-full select-none touch-none"
        style={{ containerType: "inline-size" }}
      >

        {/* Optional watercolor tree topper positioned cleanly on the bare crown tip */}
        <TreeTopperArtwork topper={topper} topOffsetPct={topperTopPct} />

        {/* Whisper-soft canopy boundary guide shown ONLY while dragging to the outer edge */}
        {showEdgeGuide && (
          <svg
            viewBox="0 0 600 780"
            className="absolute inset-0 w-full h-full pointer-events-none z-5 transition-opacity duration-150"
            aria-hidden="true"
          >
            <path
              d="M300 124 L484 618 L116 618 Z"
              fill="rgba(255, 240, 198, 0.04)"
              stroke="rgba(255, 236, 186, 0.34)"
              strokeWidth="1.4"
              strokeDasharray="6 6"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {/* Draggable objects & text tags constrained inside the evergreen branches */}
        <div className="absolute inset-0 z-10">
          {sortedItems.map((item) => {
            const isDragging = dragState?.id === item.id;
            const isResizing = resizeState?.id === item.id;
            const isRotating = rotateState?.id === item.id;
            const isSelected = selectedId === item.id;
            const x = isDragging ? dragState.curX : item.x;
            const y = isDragging ? dragState.curY : item.y;
            const activeScale = isResizing ? resizeState.curScale : item.scale;
            const activeRotation = isRotating
              ? rotateState.curRotation
              : item.rotation;
            const liftScale = isDragging ? activeScale * 1.03 : activeScale;
            const leftPct = (x / 600) * 100;
            const topPct = (y / 780) * 100;
            const glowLight = isWarmLitObject(item) && lightsOn;

            return (
              <div
                key={item.id}
                onPointerDown={(e) => handlePointerDownItem(e, item)}
                onPointerMove={(e) => handlePointerMoveItem(e, item)}
                onPointerUp={(e) => handlePointerUpItem(e, item)}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => {
                  if (item.kind !== "text") return;
                  e.stopPropagation();
                  setEditingId(item.id);
                  setEditingValue(item.text || "");
                }}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  zIndex: isSelected ? 999 : item.zIndex,
                  transform: `translate(-50%, -50%) scale(${liftScale}) rotate(${activeRotation}deg)`,
                }}
                className={`ornament-hang absolute origin-center ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
                role="button"
                tabIndex={0}
                aria-label={
                  item.kind === "text"
                    ? `텍스트: ${item.text}`
                    : item.kind === "image"
                      ? "첨부 이미지"
                      : `장식: ${item.ornamentType}`
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(item.id);
                  }
                }}
              >
                <div
                  className={`relative ${
                    isSelected && editingId !== item.id
                      ? "outline-[1.5px] outline-dashed outline-[#E8C367]/95 outline-offset-[3px] rounded-[2px]"
                      : ""
                  }`}
                >
                  {item.kind === "object" ? (
                    <div
                      className="ornament-body relative p-0.5"
                      style={{
                        filter: objectFilter(isDragging),
                      }}
                    >
                      {/* Soft warm light spill onto nearby pine branches for candle & cottage */}
                      {glowLight && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-[-18px] rounded-full -z-10"
                          style={{
                            background:
                              "radial-gradient(circle, rgba(255, 224, 148, 0.34) 0%, rgba(247, 194, 92, 0.1) 50%, transparent 72%)",
                          }}
                        />
                      )}
                      <OrnamentArtwork
                        type={item.ornamentType ?? "bauble"}
                        className="w-[9.5cqw] h-[11cqw]"
                        tintColor={item.customColor}
                      />
                    </div>
                  ) : item.kind === "image" ? (
                    <div
                      className="ornament-body"
                      style={{
                        filter: isDragging
                          ? "drop-shadow(0px 4px 10px rgba(8, 14, 22, 0.36))"
                          : undefined,
                      }}
                    >
                      <ImageTagVisual
                        src={item.imageUrl ?? ""}
                        frame={item.imageFrame ?? "none"}
                      />
                    </div>
                  ) : editingId === item.id ? (
                    <input
                      type="text"
                      maxLength={24}
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onBlur={() => commitInlineEdit(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitInlineEdit(item.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                      className="px-2.5 py-1 rounded-md text-xs font-serif bg-[#FFFDF7] text-[#2A1F18] border-2 border-[#2A1F18] focus:outline-none w-36 text-center"
                    />
                  ) : (
                    <div
                      className="ornament-body"
                      style={{ filter: objectFilter(isDragging) }}
                    >
                      <TextTagVisual
                        text={item.text || ""}
                        textStyle={item.textStyle}
                        textFont={item.textFont}
                        color={item.color}
                        customColor={item.customColor}
                        isSelected={false}
                      />
                    </div>
                  )}

                  {/* Interactive Figma-style drag handles when selected */}
                  {isSelected && editingId !== item.id && (
                    <>
                      {/* Top rotation handle */}
                      <div
                        className="pointer-events-none absolute left-1/2 -top-[22px] w-[1.5px] h-[19px] -translate-x-1/2 bg-[#E8C367]/90"
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onPointerDown={(e) => handlePointerDownRotate(e, item)}
                        onPointerMove={handlePointerMoveRotate}
                        onPointerUp={(e) => handlePointerUpRotate(e, item)}
                        onClick={(e) => e.stopPropagation()}
                        title="끌어서 회전"
                        aria-label="끌어서 회전"
                        style={{
                          transform: `translate(-50%, -50%) scale(${Math.min(
                            1.5,
                            1 / Math.max(0.55, activeScale)
                          )})`,
                        }}
                        className="absolute left-1/2 -top-[24px] w-3.5 h-3.5 rounded-full bg-white border-2 border-[#E8C367] shadow-md cursor-grab active:cursor-grabbing touch-none z-20"
                      />

                      {/* Bottom-right corner resize handle */}
                      <button
                        type="button"
                        onPointerDown={(e) => handlePointerDownResize(e, item)}
                        onPointerMove={handlePointerMoveResize}
                        onPointerUp={(e) => handlePointerUpResize(e, item)}
                        onClick={(e) => e.stopPropagation()}
                        title="끌어서 크기 조절"
                        aria-label="끌어서 크기 조절"
                        style={{
                          transform: `translate(50%, 50%) scale(${Math.min(
                            1.5,
                            1 / Math.max(0.55, activeScale)
                          )})`,
                        }}
                        className="absolute right-[-3px] bottom-[-3px] w-3.5 h-3.5 rounded-full bg-white border-2 border-[#E8C367] shadow-md cursor-nwse-resize touch-none z-20"
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
