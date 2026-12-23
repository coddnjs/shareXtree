export type SceneMode = "snow" | "fireplace";

export type OrnamentStyleId =
  | "flat-matte"
  | "soft-pastel"
  | "vintage-sepia"
  | "frost-winter"
  | "muted-film"
  | "paper-cutout"
  | "ink-charcoal"
  | "warm-candle"
  | "deep-forest"
  | "original";

export interface OrnamentStyleOption {
  id: OrnamentStyleId;
  label: string;
  description: string;
  filter: string;
  paperBorder?: boolean;
}

export const ORNAMENT_STYLE_OPTIONS: OrnamentStyleOption[] = [
  {
    id: "flat-matte",
    label: "1. 매트 수채화",
    description: "그림자를 빼고 종이에 스며든 평면적 질감",
    filter: "brightness(0.9) saturate(0.82) contrast(0.9)",
  },
  {
    id: "paper-cutout",
    label: "2. 종이 스티커",
    description: "선명한 크림색 칼선 테두리가 들어간 수제 스티커",
    filter:
      "brightness(1.0) saturate(0.88) drop-shadow(2px 0 0 #f5efe2) drop-shadow(-2px 0 0 #f5efe2) drop-shadow(0 2px 0 #f5efe2) drop-shadow(0 -2px 0 #f5efe2)",
    paperBorder: true,
  },
  {
    id: "soft-pastel",
    label: "3. 파스텔 워시",
    description: "물감을 묽게 푼 듯 맑고 연한 동화 파스텔 톤",
    filter: "brightness(1.18) saturate(0.5) contrast(0.76) opacity(0.94)",
  },
  {
    id: "frost-winter",
    label: "4. 겨울 서리",
    description: "눈 내리는 밤하늘과 어울리는 차가운 블루 톤",
    filter: "brightness(0.94) saturate(0.65) hue-rotate(155deg) contrast(0.9)",
  },
  {
    id: "vintage-sepia",
    label: "5. 빈티지 세피아",
    description: "오래된 크리스마스 엽서 같은 깊은 갈색 톤",
    filter: "sepia(0.82) brightness(0.94) saturate(0.95) contrast(0.92)",
  },
  {
    id: "deep-forest",
    label: "6. 딥 나이트",
    description: "어두운 소나무 가지 속에 고요히 묻히는 야간 톤",
    filter: "brightness(0.68) saturate(0.7) contrast(1.04)",
  },
  {
    id: "warm-candle",
    label: "7. 웜 골드",
    description: "트리 전구빛이 진하게 물든 따뜻한 황금빛 톤",
    filter: "sepia(0.42) brightness(1.08) saturate(1.32) contrast(0.95)",
  },
  {
    id: "muted-film",
    label: "8. 수채 글레이즈",
    description: "반투명하게 뒤쪽 눈·솔잎이 비치는 수채화 느낌",
    filter: "brightness(0.98) saturate(0.82) contrast(0.88) opacity(0.76)",
  },
  {
    id: "ink-charcoal",
    label: "9. 흑백 판화",
    description: "색을 뺀 모노톤 빈티지 판화 일러스트 감성",
    filter: "grayscale(1) brightness(1.04) contrast(1.18)",
  },
  {
    id: "original",
    label: "10. 원본 수채화",
    description: "보정 없는 수채화 오너먼트 원본 그대로",
    filter: "none",
  },
];

export function getOrnamentStyleFilter(styleId?: OrnamentStyleId): string {
  return (
    ORNAMENT_STYLE_OPTIONS.find((s) => s.id === (styleId ?? "original"))
      ?.filter ?? "none"
  );
}

export type TreeTopper = "none" | "star" | "ribbon" | "snowflake";

export type ItemKind = "object" | "text" | "image";

export type ImageFrameStyle = "none" | "circle" | "polaroid" | "sticker";

export const IMAGE_FRAME_STYLES: { id: ImageFrameStyle; label: string }[] = [
  { id: "none", label: "원본" },
  { id: "circle", label: "원형 볼" },
  { id: "polaroid", label: "폴라로이드" },
  { id: "sticker", label: "스티커" },
];

export type OrnamentType =
  | "velvet-bow"
  | "bauble"
  | "striped-bauble"
  | "star-charm"
  | "bear"
  | "candle"
  | "bell"
  | "stocking"
  | "candy-cane"
  | "gift"
  | "house"
  | "nutcracker"
  | "wreath"
  | "gingerbread"
  | "cocoa"
  | "reindeer"
  | "snowflake"
  | "pinecone";

export type ItemColor =
  | "cranberry"
  | "gold"
  | "ivory"
  | "pine"
  | "sky"
  | "cinnamon";

export type TextTagStyle = "paper" | "ribbon" | "wood" | "plain";

export type TextFontId = "batang" | "pen" | "gaegu" | "songmyung" | "sans";

export const TEXT_FONT_OPTIONS: {
  id: TextFontId;
  label: string;
  family: string;
}[] = [
  { id: "batang", label: "바탕", family: "var(--font-serif-kr), Georgia, serif" },
  { id: "pen", label: "손글씨", family: "var(--font-pen-kr), cursive" },
  { id: "gaegu", label: "동글", family: "var(--font-gaegu-kr), cursive" },
  { id: "songmyung", label: "명조", family: "var(--font-songmyung-kr), serif" },
  { id: "sans", label: "고딕", family: "var(--font-sans-kr), sans-serif" },
];

export function getTextFontFamily(font?: TextFontId): string {
  return (
    TEXT_FONT_OPTIONS.find((f) => f.id === font)?.family ??
    TEXT_FONT_OPTIONS[0].family
  );
}

export interface TreeItem {
  id: string;
  kind: ItemKind;
  x: number; // SVG 0..600 space — anywhere freely on the canvas
  y: number; // SVG 0..780 space
  scale: number; // 0.6..2.2
  rotation: number; // -45..45 deg
  zIndex: number;
  ornamentType?: OrnamentType;
  text?: string;
  textStyle?: TextTagStyle;
  textFont?: TextFontId;
  imageUrl?: string;
  imageFrame?: ImageFrameStyle;
  color: ItemColor;
  customColor?: string; // Optional user-picked #rrggbb hex color
  createdAt: string;
}

/**
 * Compute readable fill/deep/textOn spec from either a preset color or custom hex.
 */
export function resolveItemColor(color: ItemColor, customColor?: string) {
  if (customColor && /^#[0-9a-fA-F]{6}$/.test(customColor)) {
    const r = parseInt(customColor.slice(1, 3), 16);
    const g = parseInt(customColor.slice(3, 5), 16);
    const b = parseInt(customColor.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const darker = `#${Math.max(0, Math.round(r * 0.72))
      .toString(16)
      .padStart(2, "0")}${Math.max(0, Math.round(g * 0.72))
      .toString(16)
      .padStart(2, "0")}${Math.max(0, Math.round(b * 0.72))
      .toString(16)
      .padStart(2, "0")}`;
    return {
      id: "custom" as const,
      fill: customColor,
      deep: darker,
      textOn: lum > 0.62 ? "#25201a" : "#faf6ee",
      isLight: lum > 0.62,
    };
  }
  const spec = getColorSpec(color);
  return {
    id: spec.id,
    fill: spec.fill,
    deep: spec.deep,
    textOn: spec.textOn,
    isLight: spec.id === "ivory" || spec.id === "gold",
  };
}

export interface TreeSettings {
  title: string;
  topper: TreeTopper;
  scene: SceneMode;
  ornamentStyle: OrnamentStyleId;
  updatedAt: string;
}

export interface TreePayload {
  settings: TreeSettings;
  items: TreeItem[];
  storageMode: "redis" | "local";
}

export const ORNAMENT_TYPES: { id: OrnamentType; label: string }[] = [
  { id: "velvet-bow", label: "리본" },
  { id: "bauble", label: "유리 볼" },
  { id: "striped-bauble", label: "줄무늬 볼" },
  { id: "star-charm", label: "별" },
  { id: "bear", label: "곰돌이" },
  { id: "candle", label: "촛불" },
  { id: "bell", label: "종" },
  { id: "stocking", label: "양말" },
  { id: "candy-cane", label: "지팡이" },
  { id: "gift", label: "선물" },
  { id: "house", label: "미니 집" },
  { id: "nutcracker", label: "병정" },
  { id: "wreath", label: "리스" },
  { id: "gingerbread", label: "쿠키" },
  { id: "cocoa", label: "코코아" },
  { id: "reindeer", label: "루돌프" },
  { id: "snowflake", label: "눈꽃" },
  { id: "pinecone", label: "솔방울" },
];

export const ITEM_COLORS: {
  id: ItemColor;
  label: string;
  fill: string;
  deep: string;
  trim: string;
  textOn: string;
}[] = [
  {
    id: "cranberry",
    label: "버건디",
    fill: "#A33E3A",
    deep: "#611F1F",
    trim: "#F2E2C2",
    textOn: "#FAF5EB",
  },
  {
    id: "gold",
    label: "앤틱 골드",
    fill: "#D8B364",
    deep: "#8E6826",
    trim: "#FFF4D9",
    textOn: "#261B0D",
  },
  {
    id: "ivory",
    label: "프로스트 크림",
    fill: "#EFE9DC",
    deep: "#BCB4A4",
    trim: "#9C3D39",
    textOn: "#2A251F",
  },
  {
    id: "pine",
    label: "딥 파인",
    fill: "#3E6653",
    deep: "#203B2E",
    trim: "#EAD5A8",
    textOn: "#F5F2EA",
  },
  {
    id: "sky",
    label: "더스티 블루",
    fill: "#5E7E90",
    deep: "#314957",
    trim: "#F0EAE0",
    textOn: "#F6F3EC",
  },
  {
    id: "cinnamon",
    label: "시나몬 우드",
    fill: "#9C6946",
    deep: "#5C3921",
    trim: "#F2E5CF",
    textOn: "#FAF3E8",
  },
];

export function getColorSpec(color: ItemColor) {
  return ITEM_COLORS.find((c) => c.id === color) ?? ITEM_COLORS[0];
}

export const TEXT_TAG_STYLES: { id: TextTagStyle; label: string }[] = [
  { id: "paper", label: "종이 택" },
  { id: "ribbon", label: "리본" },
  { id: "wood", label: "우드 명패" },
  { id: "plain", label: "스티커" },
];

export const TOPPER_OPTIONS: { id: TreeTopper; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "star", label: "별" },
  { id: "ribbon", label: "리본" },
  { id: "snowflake", label: "눈꽃" },
];

export const QUICK_TEXT_PRESETS = [
  "메리 크리스마스",
  "수고했어요",
  "칼퇴 기원",
  "2027 화이팅",
  "건강하세요",
  "행복한 연말",
];

// Starts completely bare at 0 decorations in a snowy winter forest clearing!
export const DEFAULT_SETTINGS: TreeSettings = {
  title: "우리 회사 트리",
  topper: "none",
  scene: "snow",
  ornamentStyle: "original",
  updatedAt: new Date(0).toISOString(),
};

/**
 * Strictly snaps any coordinate inside the actual evergreen pine canopy
 * (in centered 600x780 frame coordinates) so nothing ever floats in mid-air.
 */
export function clampCoords(x: number, y: number): { x: number; y: number } {
  const cy = Math.max(134, Math.min(618, Math.round(y)));
  const progress = (cy - 115) / (618 - 115); // 0 at crown -> 1 at wide base
  const halfWidth = 16 + Math.pow(Math.max(0, progress), 0.94) * 166;
  const cx = Math.max(
    Math.round(300 - halfWidth),
    Math.min(Math.round(300 + halfWidth), Math.round(x))
  );
  return { x: cx, y: cy };
}

export function isNearCanopyEdge(x: number, y: number): boolean {
  if (y <= 142 || y >= 610) return true;
  const progress = (y - 115) / (618 - 115);
  const halfWidth = 16 + Math.pow(Math.max(0, progress), 0.94) * 166;
  return Math.abs(x - 300) >= halfWidth - 10;
}

const SUGGESTED_SLOTS_SNOW: { x: number; y: number }[] = [
  { x: 300, y: 268 },
  { x: 258, y: 342 },
  { x: 346, y: 344 },
  { x: 224, y: 424 },
  { x: 308, y: 426 },
  { x: 382, y: 422 },
  { x: 192, y: 506 },
  { x: 274, y: 508 },
  { x: 356, y: 510 },
  { x: 416, y: 502 },
  { x: 228, y: 576 },
  { x: 310, y: 580 },
  { x: 388, y: 574 },
  { x: 298, y: 204 },
  { x: 170, y: 568 },
  { x: 432, y: 564 },
  { x: 278, y: 298 },
  { x: 332, y: 304 },
  { x: 256, y: 382 },
  { x: 350, y: 386 },
  { x: 234, y: 468 },
  { x: 374, y: 466 },
];

export function pickOpenTreeSpot(
  existing: Pick<TreeItem, "x" | "y">[]
): { x: number; y: number } {
  const slots = SUGGESTED_SLOTS_SNOW;
  if (existing.length === 0) return slots[0];
  let best = slots[0];
  let bestDist = -1;
  for (const slot of slots) {
    let minDist = Infinity;
    for (const item of existing) {
      const d = Math.hypot(slot.x - item.x, slot.y - item.y);
      if (d < minDist) minDist = d;
    }
    if (minDist > bestDist) {
      bestDist = minDist;
      best = slot;
    }
  }
  if (bestDist < 34) {
    const angle = (existing.length * 137.5 * Math.PI) / 180;
    return clampCoords(
      best.x + Math.cos(angle) * 26,
      best.y + Math.sin(angle) * 18
    );
  }
  return clampCoords(best.x, best.y);
}
