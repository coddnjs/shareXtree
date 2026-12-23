"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  ArrowUpToLine,
  Check,
  ImagePlus,
  Lightbulb,
  Link2,
  Palette,
  Plus,
  Snowflake,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import { defaultThemeSlug, themes } from "@/astryx-themes";
import {
  IMAGE_FRAME_STYLES,
  ITEM_COLORS,
  ORNAMENT_STYLE_OPTIONS,
  ORNAMENT_TYPES,
  TEXT_FONT_OPTIONS,
  TEXT_TAG_STYLES,
  TOPPER_OPTIONS,
  type ImageFrameStyle,
  type ItemColor,
  type OrnamentStyleId,
  type OrnamentType,
  type SceneMode,
  type TextFontId,
  type TextTagStyle,
  type TreeItem,
  type TreePayload,
  type TreeSettings,
  type TreeTopper,
} from "@/lib/types";
import { ColorPickerPopover } from "./ColorPickerPopover";
import { OrnamentArtwork } from "./OrnamentArtwork";
import { SnowCanvas } from "./SnowCanvas";
import { ImageTagVisual, TextTagVisual, TreeCanvas } from "./TreeCanvas";

interface TreeAppProps {
  initialData: TreePayload;
}

type DockTray = "none" | "object" | "text" | "image" | "topper" | "style";

async function compressImageIfNeeded(file: File): Promise<File> {
  // Preserve animated GIFs and already small files untouched
  if (file.type === "image/gif" || file.size <= 300 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 640;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const preserveAlpha =
      file.type === "image/png" || file.type === "image/webp";
    const outType = preserveAlpha ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outType, preserveAlpha ? undefined : 0.86)
    );
    if (!blob || blob.size >= file.size) return file;
    const ext = outType === "image/png" ? "png" : "jpg";
    return new File([blob], `upload.${ext}`, { type: outType });
  } catch {
    return file;
  }
}

export function TreeApp({ initialData }: TreeAppProps) {
  const [settings, setSettings] = useState<TreeSettings>(initialData.settings);
  const [items, setItems] = useState<TreeItem[]>(initialData.items);
  const scene: SceneMode = "snow";
  const [effectsOn, setEffectsOn] = useState(true);
  const [lightsOn, setLightsOn] = useState(true);

  const [openTray, setOpenTray] = useState<DockTray>("none");
  const [activeColor, setActiveColor] = useState<ItemColor>("ivory");
  const [customColor, setCustomColor] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState("");
  const [textStyle, setTextStyle] = useState<TextTagStyle>("paper");
  const [textFont, setTextFont] = useState<TextFontId>("batang");
  const [imageFrame, setImageFrame] = useState<ImageFrameStyle>("none");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(initialData.settings.title);

  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const interactingRef = useRef(false);

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2200);
  }, []);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  // Sync live changes from coworkers gently every 8s when tab is visible
  useEffect(() => {
    const id = window.setInterval(async () => {
      if (document.visibilityState !== "visible" || interactingRef.current) {
        return;
      }
      try {
        const res = await fetch("/api/tree", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as TreePayload;
        setSettings(data.settings);
        setItems(data.items);
      } catch {
        // silent retry
      }
    }, 8000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        setSelectedId(null);
        setOpenTray("none");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTray = (tray: Exclude<DockTray, "none">) => {
    setSelectedId(null);
    setOpenTray((prev) => (prev === tray ? "none" : tray));
  };

  const addObject = async (ornamentType: OrnamentType) => {
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "object",
          scene,
          ornamentType,
          color: activeColor,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        flashNotice(json.error || "추가하지 못했습니다");
        return;
      }
      const created = json.item as TreeItem;
      setItems((prev) => [...prev, created]);
      const label =
        ORNAMENT_TYPES.find((o) => o.id === ornamentType)?.label ?? "장식";
      flashNotice(`${label} 달기 완료 — 끌어서 위치를 옮겨보세요`);
    } catch {
      flashNotice("네트워크 오류가 발생했습니다");
    }
  };

  const addText = async (raw?: string) => {
    const text = (raw ?? textDraft).trim();
    if (!text) return;
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "text",
          scene,
          text,
          textStyle,
          textFont,
          color: activeColor,
          ...(customColor ? { customColor } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        flashNotice(json.error || "추가하지 못했습니다");
        return;
      }
      const created = json.item as TreeItem;
      setItems((prev) => [...prev, created]);
      flashNotice(`"${text}" 추가됨 — 끌어서 위치를 옮겨보세요`);
      if (!raw) setTextDraft("");
    } catch {
      flashNotice("네트워크 오류가 발생했습니다");
    }
  };

  const uploadAndAddImage = async (
    rawFile: File,
    coords?: { x: number; y: number }
  ) => {
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    if (!allowed.includes(rawFile.type)) {
      flashNotice("PNG, JPG, WebP, GIF 이미지만 첨부할 수 있어요");
      return;
    }
    if (rawFile.size > 5 * 1024 * 1024) {
      flashNotice("이미지 크기는 5MB 이하만 가능해요");
      return;
    }
    setUploadingImage(true);
    try {
      const file = await compressImageIfNeeded(rawFile);
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/uploads", { method: "POST", body: fd });
      const upJson = await upRes.json();
      if (!upRes.ok || !upJson.url) {
        flashNotice(upJson.error || "이미지를 올리지 못했습니다");
        return;
      }

      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "image",
          scene,
          imageUrl: upJson.url,
          imageFrame,
          color: "ivory",
          ...(coords ? { x: coords.x, y: coords.y } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        flashNotice(json.error || "추가하지 못했습니다");
        return;
      }
      const created = json.item as TreeItem;
      setItems((prev) => [...prev, created]);
      setSelectedId(created.id);
      setOpenTray("none");
      flashNotice("이미지 추가됨 — 끌어서 위치·크기·회전을 맞춰보세요");
    } catch {
      flashNotice("이미지 업로드 중 오류가 발생했습니다");
    } finally {
      setUploadingImage(false);
    }
  };

  const patchItem = async (
    id: string,
    patch: {
      x?: number;
      y?: number;
      scale?: number;
      rotation?: number;
      bringToFront?: boolean;
      text?: string;
      textStyle?: TextTagStyle;
      textFont?: TextFontId;
      imageFrame?: ImageFrameStyle;
      color?: ItemColor;
      customColor?: string | null;
    }
  ) => {
    interactingRef.current = true;
    setItems((prev) => {
      const maxZ = prev.reduce((m, it) => Math.max(m, it.zIndex), 0);
      return prev.map((it) => {
        if (it.id !== id) return it;
        return {
          ...it,
          ...(patch.x !== undefined ? { x: patch.x } : {}),
          ...(patch.y !== undefined ? { y: patch.y } : {}),
          ...(patch.scale !== undefined
            ? { scale: Math.max(0.4, Math.min(2.6, patch.scale)) }
            : {}),
          ...(patch.rotation !== undefined
            ? { rotation: Math.max(-180, Math.min(180, patch.rotation)) }
            : {}),
          ...(patch.bringToFront ? { zIndex: maxZ + 1 } : {}),
          ...(patch.text !== undefined ? { text: patch.text } : {}),
          ...(patch.textStyle !== undefined ? { textStyle: patch.textStyle } : {}),
          ...(patch.textFont !== undefined ? { textFont: patch.textFont } : {}),
          ...(patch.imageFrame !== undefined
            ? { imageFrame: patch.imageFrame }
            : {}),
          ...(patch.color !== undefined ? { color: patch.color } : {}),
          ...(patch.customColor === null
            ? { customColor: undefined }
            : patch.customColor !== undefined
              ? { customColor: patch.customColor }
              : {}),
        };
      });
    });

    try {
      const res = await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const json = await res.json();
        const saved = json.item as TreeItem;
        setItems((prev) => prev.map((it) => (it.id === saved.id ? saved : it)));
      }
    } finally {
      window.setTimeout(() => {
        interactingRef.current = false;
      }, 300);
    }
  };

  const removeItem = async (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (selectedId === id) setSelectedId(null);
    try {
      await fetch(`/api/items/${id}`, { method: "DELETE" });
    } catch {
      flashNotice("삭제하지 못했습니다");
    }
  };

  const saveSettings = async (patch: {
    title?: string;
    topper?: TreeTopper;
    scene?: SceneMode;
    ornamentStyle?: OrnamentStyleId;
  }) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
    } catch {
      // silent
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      flashNotice("링크를 복사했습니다");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      flashNotice("주소창 링크를 복사해 주세요");
    }
  };

  const sectionBg = "#141e28";

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      <div className="relative w-full h-[100dvh] overflow-hidden text-primary bg-body">
        {/* Full-screen seamless watercolor winter scene */}
        <section
          className="relative w-full h-full flex items-center justify-center overflow-hidden"
          style={{ background: sectionBg }}
        >
          <SnowCanvas enabled={effectsOn} scene={scene} />

          <TreeCanvas
            items={items}
            selectedId={selectedId}
            topper={settings.topper}
            lightsOn={lightsOn}
            scene={scene}
            ornamentStyle={settings.ornamentStyle}
            onSelect={(id) => {
              setSelectedId(id);
              if (id) setOpenTray("none");
            }}
            onMoveCommit={(id, x, y) => patchItem(id, { x, y })}
            onTransformCommit={(id, patch) => patchItem(id, patch)}
            onTextEditCommit={(id, text) => patchItem(id, { text })}
            onDropImageFile={(file, coords) => uploadAndAddImage(file, coords)}
          />
        </section>

        {/* Quiet Floating Top Bar */}
        <header className="pointer-events-none fixed top-0 inset-x-0 z-50 p-3 sm:p-4 flex items-center justify-between gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-3 rounded-2xl px-4 py-2 bg-[#161a1e]/72 backdrop-blur-md border border-white/12 shadow-lg">
            {editingTitle ? (
              <TextInput
                label="트리 이름"
                isLabelHidden
                size="sm"
                hasAutoFocus
                value={titleDraft}
                onChange={(v) => setTitleDraft(v)}
                onEnter={() => {
                  const trimmed = titleDraft.trim();
                  if (trimmed) saveSettings({ title: trimmed });
                  setEditingTitle(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setTitleDraft(settings.title);
                    setEditingTitle(false);
                  }
                }}
                width={170}
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(settings.title);
                  setEditingTitle(true);
                }}
                title="클릭하여 이름 변경"
                className="cursor-pointer hover:opacity-80 transition-opacity text-left"
              >
                <Heading level={5} accessibilityLevel={1} weight="semibold">
                  {settings.title}
                </Heading>
              </button>
            )}
            <Text type="supporting" size="xsm" hasTabularNumbers color="secondary">
              장식 {items.length}개
            </Text>
          </div>

          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl p-1.5 bg-[#161a1e]/72 backdrop-blur-md border border-white/12 shadow-lg">
            <Button
              label={lightsOn ? "조명 어둡게" : "조명 밝게"}
              variant={lightsOn ? "secondary" : "ghost"}
              size="sm"
              isIconOnly
              tooltip={lightsOn ? "조명 어둡게" : "조명 밝게"}
              icon={<Lightbulb size={15} strokeWidth={1.6} />}
              onClick={() => setLightsOn((v) => !v)}
            />
            <Button
              label={effectsOn ? "눈 멈추기" : "눈 내리기"}
              variant={effectsOn ? "secondary" : "ghost"}
              size="sm"
              isIconOnly
              tooltip={effectsOn ? "눈 멈추기" : "눈 내리기"}
              icon={<Snowflake size={15} strokeWidth={1.6} />}
              onClick={() => setEffectsOn((v) => !v)}
            />
            <Button
              label={copied ? "복사됨" : "링크 복사"}
              variant="primary"
              size="sm"
              icon={
                copied ? (
                  <Check size={14} strokeWidth={1.8} />
                ) : (
                  <Link2 size={14} strokeWidth={1.6} />
                )
              }
              onClick={copyLink}
            />
          </div>
        </header>

        {/* Subtle Floating Toast above bottom dock */}
        {notice && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-24 inset-x-0 z-40 flex justify-center px-4"
            style={{
              bottom: openTray !== "none" ? "232px" : "86px",
            }}
          >
            <div className="rounded-xl px-4 py-2 text-xs font-medium bg-[#161a1e]/85 text-white border border-white/15 backdrop-blur-md shadow-lg">
              {notice}
            </div>
          </div>
        )}

        {/* Bottom Dock + Slide-up Picker Trays */}
        <div className="pointer-events-none fixed bottom-0 inset-x-0 z-50 flex flex-col items-center gap-2.5 p-3 sm:p-4">
          {/* Expandable bottom picker tray (opens only when user clicks 장식 / 텍스트 / 꼭대기!) */}
          {!selectedItem && openTray === "object" && (
            <div className="pointer-events-auto w-full max-w-[780px] rounded-2xl p-3 bg-[#161a1e]/82 backdrop-blur-xl border border-white/14 shadow-2xl">
              <div className="flex items-center justify-between px-1 pb-2">
                <Text type="label" size="xsm" color="secondary">
                  눌러서 트리에 달기
                </Text>
                <button
                  type="button"
                  onClick={() => setOpenTray("none")}
                  aria-label="닫기"
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <X size={15} strokeWidth={1.6} />
                </button>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {ORNAMENT_TYPES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addObject(item.id)}
                    title={`${item.label} 달기`}
                    className="shrink-0 w-[68px] flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 border border-white/10 bg-white/[0.04] hover:bg-white/[0.12] hover:border-white/25 transition-colors cursor-pointer active:scale-95"
                  >
                    <OrnamentArtwork type={item.id} className="w-11 h-12" />
                    <span className="text-[11px] text-white/75 whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!selectedItem && openTray === "text" && (
            <div className="pointer-events-auto w-full max-w-[700px] rounded-2xl p-3.5 bg-[#161a1e]/88 backdrop-blur-xl border border-white/14 shadow-2xl space-y-3">
              {/* Input row */}
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <TextInput
                    label="나무에 달 문구"
                    isLabelHidden
                    hasAutoFocus
                    placeholder="나무에 꾸미고 싶은 텍스트를 입력해 주세요"
                    value={textDraft}
                    onChange={setTextDraft}
                    onEnter={() => addText()}
                    hasClear
                    size="sm"
                  />
                </div>
                <Button
                  label="달기"
                  variant="primary"
                  size="sm"
                  isDisabled={!textDraft.trim()}
                  icon={<Plus size={15} strokeWidth={1.8} />}
                  onClick={() => addText()}
                />
                <button
                  type="button"
                  onClick={() => setOpenTray("none")}
                  aria-label="닫기"
                  className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={16} strokeWidth={1.6} />
                </button>
              </div>

              {/* Live visual preview cards for all 4 styles (종이 택 / 리본 / 우드 명패 / 스티커) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TEXT_TAG_STYLES.map((s) => {
                  const active = textStyle === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setTextStyle(s.id)}
                      className={`flex flex-col items-center justify-between gap-1.5 rounded-xl px-2 py-2.5 border transition-colors cursor-pointer min-h-[70px] overflow-hidden ${
                        active
                          ? "border-[#E8C367] bg-white/14"
                          : "border-white/10 bg-[#1e2d3a]/65 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex-1 flex items-center justify-center pt-1 max-w-full overflow-hidden">
                        <TextTagVisual
                          text={textDraft.trim().slice(0, 10) || "미리보기"}
                          textStyle={s.id}
                          textFont={textFont}
                          color={activeColor}
                          customColor={customColor ?? undefined}
                          compact
                        />
                      </div>
                      <span
                        className={`text-[10.5px] font-medium ${
                          active ? "text-[#E8C367]" : "text-white/60"
                        }`}
                      >
                        {s.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Fonts + preset colors + custom color picker */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {TEXT_FONT_OPTIONS.map((font) => {
                    const active = textFont === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => setTextFont(font.id)}
                        style={{ fontFamily: font.family }}
                        className={`shrink-0 px-3 py-1 rounded-lg text-[14px] border transition-colors cursor-pointer ${
                          active
                            ? "border-white bg-white text-[#181a1d] font-semibold"
                            : "border-white/12 bg-white/[0.05] text-white/80 hover:bg-white/[0.12]"
                        }`}
                      >
                        {font.label}
                      </button>
                    );
                  })}
                </div>

                <HStack gap={1.5} vAlign="center">
                  {ITEM_COLORS.map((swatch) => {
                    const selected = !customColor && activeColor === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => {
                          setCustomColor(null);
                          setActiveColor(swatch.id);
                        }}
                        aria-label={swatch.label}
                        title={swatch.label}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform active:scale-95 flex items-center justify-center border ${
                          selected
                            ? "border-white ring-2 ring-offset-1 ring-offset-[#161a1e] ring-white/70"
                            : "border-white/25"
                        }`}
                        style={{ backgroundColor: swatch.fill }}
                      >
                        {selected && (
                          <Check
                            size={12}
                            strokeWidth={2.5}
                            style={{ color: swatch.textOn }}
                          />
                        )}
                      </button>
                    );
                  })}
                  <ColorPickerPopover
                    value={customColor ?? "#d8b364"}
                    isCustomActive={Boolean(customColor)}
                    onChange={(hex) => setCustomColor(hex)}
                  />
                </HStack>
              </div>
            </div>
          )}

          {!selectedItem && openTray === "image" && (
            <div className="pointer-events-auto w-full max-w-[540px] rounded-2xl p-3 bg-[#161a1e]/88 backdrop-blur-xl border border-white/14 shadow-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadAndAddImage(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white text-[#181a1d] hover:bg-white/90 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Upload size={15} strokeWidth={1.8} />
                  <span>
                    {uploadingImage ? "올리는 중..." : "이미지 파일 선택"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenTray("none")}
                  aria-label="닫기"
                  className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={15} strokeWidth={1.6} />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {IMAGE_FRAME_STYLES.map((f) => {
                  const active = imageFrame === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setImageFrame(f.id)}
                      className={`flex flex-col items-center justify-between gap-1.5 rounded-xl px-2 py-2.5 border transition-colors cursor-pointer min-h-[76px] ${
                        active
                          ? "border-[#E8C367] bg-white/14 text-white"
                          : "border-white/12 bg-white/[0.04] text-white/75 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-center h-12">
                        <ImageTagVisual
                          src="/images/ornaments/bear.png"
                          frame={f.id}
                          compact
                        />
                      </div>
                      <span className="text-[11px] font-medium">{f.label}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-center text-[11px] text-white/55">
                PNG·JPG·WebP·GIF (최대 5MB) · 트리에 바로 드래그해서 놓아도 돼요
              </p>
            </div>
          )}

          {!selectedItem && openTray === "topper" && (
            <div className="pointer-events-auto rounded-2xl p-2.5 bg-[#161a1e]/82 backdrop-blur-xl border border-white/14 shadow-2xl flex items-center gap-2">
              {TOPPER_OPTIONS.map((opt) => {
                const active = settings.topper === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => saveSettings({ topper: opt.id })}
                    className={`flex flex-col items-center justify-center gap-1 w-16 h-16 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? "border-[#E8C367] bg-white/14 text-white"
                        : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"
                    }`}
                  >
                    {opt.id === "none" ? (
                      <X size={18} strokeWidth={1.6} />
                    ) : (
                      <OrnamentArtwork
                        type={
                          opt.id === "star"
                            ? "star-charm"
                            : opt.id === "ribbon"
                              ? "velvet-bow"
                              : "snowflake"
                        }
                        className="w-9 h-10"
                      />
                    )}
                    <span className="text-[11px]">{opt.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setOpenTray("none")}
                aria-label="닫기"
                className="p-1.5 ml-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={15} strokeWidth={1.6} />
              </button>
            </div>
          )}

          {!selectedItem && openTray === "style" && (
            <div className="pointer-events-auto w-full max-w-[820px] rounded-2xl p-3 bg-[#161a1e]/86 backdrop-blur-xl border border-white/14 shadow-2xl">
              <div className="flex items-center justify-between px-1 pb-2">
                <Text type="label" size="xsm" color="secondary">
                  오너먼트 시안 10종 (누르면 트리에 즉시 반영)
                </Text>
                <div className="flex items-center gap-2">
                  <a
                    href="/styles"
                    className="text-[11px] text-white/75 hover:text-white underline underline-offset-2"
                  >
                    크게 비교하기
                  </a>
                  <button
                    type="button"
                    onClick={() => setOpenTray("none")}
                    aria-label="닫기"
                    className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                  >
                    <X size={15} strokeWidth={1.6} />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {ORNAMENT_STYLE_OPTIONS.map((opt) => {
                  const active = (settings.ornamentStyle ?? "original") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        saveSettings({ ornamentStyle: opt.id });
                        flashNotice(`${opt.label} 스타일 적용됨`);
                      }}
                      className={`shrink-0 w-[124px] flex flex-col items-center gap-1.5 rounded-xl p-2 border transition-colors cursor-pointer ${
                        active
                          ? "border-[#E8C367] bg-white/14 text-white"
                          : "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10"
                      }`}
                    >
                      <div className="relative w-full h-16 rounded-lg overflow-hidden bg-[#1e2d3a] flex items-center justify-center gap-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/ornaments/velvet-bow.png"
                          alt=""
                          className="w-11 h-12 object-contain"
                          style={{ filter: opt.filter }}
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/ornaments/bauble.png"
                          alt=""
                          className="w-11 h-12 object-contain"
                          style={{ filter: opt.filter }}
                        />
                      </div>
                      <span className="text-[11px] font-medium whitespace-nowrap">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Contextual bottom bar when an item on the tree IS selected */}
          {selectedItem ? (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl p-2 bg-[#161a1e]/88 backdrop-blur-xl border border-white/16 shadow-2xl">
              <span className="px-2 text-[11px] font-mono tabular-nums text-white/65">
                {Math.round(selectedItem.scale * 100)}%
              </span>
              {selectedItem.kind === "object" && (
                <>
                  <Divider orientation="vertical" />
                  <HStack gap={1} vAlign="center" paddingInline={1}>
                    <button
                      type="button"
                      onClick={() =>
                        patchItem(selectedItem.id, { customColor: null })
                      }
                      className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        !selectedItem.customColor
                          ? "border-[#E8C367] bg-white/16 text-[#E8C367]"
                          : "border-white/15 text-white/75 hover:bg-white/10"
                      }`}
                    >
                      원본
                    </button>
                    {ITEM_COLORS.map((swatch) => {
                      const active =
                        selectedItem.customColor?.toLowerCase() ===
                        swatch.fill.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() =>
                            patchItem(selectedItem.id, {
                              color: swatch.id,
                              customColor: swatch.fill,
                            })
                          }
                          aria-label={swatch.label}
                          title={swatch.label}
                          className={`w-5 h-5 rounded-full cursor-pointer border ${
                            active
                              ? "border-white ring-1 ring-white/80"
                              : "border-white/25"
                          }`}
                          style={{ backgroundColor: swatch.fill }}
                        />
                      );
                    })}
                    <ColorPickerPopover
                      value={selectedItem.customColor ?? "#d8b364"}
                      isCustomActive={Boolean(
                        selectedItem.customColor &&
                          !ITEM_COLORS.some(
                            (s) =>
                              s.fill.toLowerCase() ===
                              selectedItem.customColor?.toLowerCase()
                          )
                      )}
                      size="sm"
                      onChange={(hex) =>
                        patchItem(selectedItem.id, { customColor: hex })
                      }
                    />
                  </HStack>
                </>
              )}
              {selectedItem.kind === "image" && (
                <>
                  <Divider orientation="vertical" />
                  <HStack gap={1} vAlign="center" paddingInline={1}>
                    {IMAGE_FRAME_STYLES.map((f) => {
                      const active =
                        (selectedItem.imageFrame ?? "none") === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            patchItem(selectedItem.id, { imageFrame: f.id })
                          }
                          className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? "border-[#E8C367] bg-white/16 text-[#E8C367]"
                              : "border-white/15 text-white/75 hover:bg-white/10"
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </HStack>
                </>
              )}
              {selectedItem.kind === "text" && (
                <>
                  <Divider orientation="vertical" />
                  <HStack gap={1} vAlign="center" paddingInline={1}>
                    {TEXT_TAG_STYLES.map((s) => {
                      const active = (selectedItem.textStyle ?? "paper") === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            patchItem(selectedItem.id, { textStyle: s.id })
                          }
                          className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? "border-[#E8C367] bg-white/16 text-[#E8C367]"
                              : "border-white/15 text-white/75 hover:bg-white/10"
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </HStack>
                  <Divider orientation="vertical" />
                  <HStack gap={1} vAlign="center" paddingInline={1}>
                    {TEXT_FONT_OPTIONS.map((font) => {
                      const active = (selectedItem.textFont ?? "batang") === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() =>
                            patchItem(selectedItem.id, { textFont: font.id })
                          }
                          style={{ fontFamily: font.family }}
                          className={`px-2 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                            active
                              ? "border-white bg-white text-[#181a1d] font-semibold"
                              : "border-white/15 text-white/75 hover:bg-white/10"
                          }`}
                        >
                          {font.label}
                        </button>
                      );
                    })}
                  </HStack>
                  <Divider orientation="vertical" />
                  <HStack gap={1} vAlign="center" paddingInline={1}>
                    {ITEM_COLORS.map((swatch) => {
                      const active =
                        !selectedItem.customColor &&
                        selectedItem.color === swatch.id;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() =>
                            patchItem(selectedItem.id, {
                              color: swatch.id,
                              customColor: null,
                            })
                          }
                          aria-label={swatch.label}
                          title={swatch.label}
                          className={`w-5 h-5 rounded-full cursor-pointer border ${
                            active
                              ? "border-white ring-1 ring-white/80"
                              : "border-white/25"
                          }`}
                          style={{ backgroundColor: swatch.fill }}
                        />
                      );
                    })}
                    <ColorPickerPopover
                      value={selectedItem.customColor ?? "#d8b364"}
                      isCustomActive={Boolean(selectedItem.customColor)}
                      size="sm"
                      onChange={(hex) =>
                        patchItem(selectedItem.id, { customColor: hex })
                      }
                    />
                  </HStack>
                </>
              )}
              <Divider orientation="vertical" />
              <Button
                label="맨 앞으로"
                variant="ghost"
                size="sm"
                isIconOnly
                tooltip="맨 앞으로"
                icon={<ArrowUpToLine size={14} strokeWidth={1.6} />}
                onClick={() =>
                  patchItem(selectedItem.id, { bringToFront: true })
                }
              />
              <Button
                label="삭제"
                variant="destructive"
                size="sm"
                isIconOnly
                tooltip="삭제"
                icon={<Trash2 size={14} strokeWidth={1.6} />}
                onClick={() => removeItem(selectedItem.id)}
              />
              <Button
                label="완료"
                variant="primary"
                size="sm"
                onClick={() => setSelectedId(null)}
              />
            </div>
          ) : (
            /* Main sleek compact bottom action dock */
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl p-1.5 bg-[#161a1e]/82 backdrop-blur-xl border border-white/14 shadow-2xl">
              <button
                type="button"
                onClick={() => toggleTray("object")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  openTray === "object"
                    ? "bg-white text-[#181a1d]"
                    : "text-white/90 hover:bg-white/10"
                }`}
              >
                <Sparkles size={15} strokeWidth={1.7} />
                <span>장식</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTray("text")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  openTray === "text"
                    ? "bg-white text-[#181a1d]"
                    : "text-white/90 hover:bg-white/10"
                }`}
              >
                <Type size={15} strokeWidth={1.7} />
                <span>텍스트</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTray("image")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  openTray === "image"
                    ? "bg-white text-[#181a1d]"
                    : "text-white/90 hover:bg-white/10"
                }`}
              >
                <ImagePlus size={15} strokeWidth={1.7} />
                <span>사진</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTray("topper")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  openTray === "topper"
                    ? "bg-white text-[#181a1d]"
                    : "text-white/90 hover:bg-white/10"
                }`}
              >
                <Plus size={15} strokeWidth={1.7} />
                <span>꼭대기</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTray("style")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  openTray === "style"
                    ? "bg-white text-[#181a1d]"
                    : "text-white/90 hover:bg-white/10"
                }`}
              >
                <Palette size={15} strokeWidth={1.7} />
                <span>시안 10종</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </Theme>
  );
}
