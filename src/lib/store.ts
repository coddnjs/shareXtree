import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { Redis } from "@upstash/redis";
import {
  clampCoords,
  DEFAULT_SETTINGS,
  pickOpenTreeSpot,
  type ImageFrameStyle,
  type ItemColor,
  type ItemKind,
  type OrnamentStyleId,
  type OrnamentType,
  type SceneMode,
  type TextFontId,
  type TextTagStyle,
  type TreeItem,
  type TreePayload,
  type TreeSettings,
  type TreeTopper,
} from "./types";

const REDIS_KEYS = {
  initialized: "company-tree:v5:initialized",
  settings: "company-tree:v5:settings",
  items: "company-tree:v5:items",
};

const LOCAL_FILE = path.join(process.cwd(), ".data", "tree-snow-v5.json");
const MAX_ITEMS = 300;

interface LocalStoreData {
  initialized: boolean;
  settings: TreeSettings;
  items: Record<string, TreeItem>;
}

let cachedRedis: Redis | null = null;

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  if (!cachedRedis) {
    cachedRedis = new Redis({ url, token });
  }
  return cachedRedis;
}

async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(LOCAL_FILE, "utf8");
    return JSON.parse(raw) as LocalStoreData;
  } catch {
    const fresh: LocalStoreData = {
      initialized: true,
      settings: { ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() },
      items: {},
    };
    await writeLocalStore(fresh);
    return fresh;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(data, null, 2), "utf8");
}

async function ensureRedisInitialized(redis: Redis): Promise<void> {
  const initialized = await redis.get<boolean | string>(REDIS_KEYS.initialized);
  if (initialized) return;

  await redis.set(REDIS_KEYS.settings, {
    ...DEFAULT_SETTINGS,
    updatedAt: new Date().toISOString(),
  });
  await redis.set(REDIS_KEYS.initialized, "1");
}

function sortItems(list: TreeItem[]): TreeItem[] {
  return [...list].sort((a, b) => a.zIndex - b.zIndex);
}

export async function getTreePayload(): Promise<TreePayload> {
  const redis = getRedisClient();
  if (redis) {
    await ensureRedisInitialized(redis);
    const [settingsRaw, hash] = await Promise.all([
      redis.get<TreeSettings>(REDIS_KEYS.settings),
      redis.hgetall<Record<string, TreeItem>>(REDIS_KEYS.items),
    ]);
    return {
      settings: { ...DEFAULT_SETTINGS, ...(settingsRaw ?? {}) },
      items: sortItems(hash ? Object.values(hash) : []),
      storageMode: "redis",
    };
  }

  const local = await readLocalStore();
  return {
    settings: { ...DEFAULT_SETTINGS, ...local.settings },
    items: sortItems(Object.values(local.items)),
    storageMode: "local",
  };
}

export interface CreateItemInput {
  kind: ItemKind;
  scene?: SceneMode;
  ornamentType?: OrnamentType;
  text?: string;
  textStyle?: TextTagStyle;
  textFont?: TextFontId;
  imageUrl?: string;
  imageFrame?: ImageFrameStyle;
  color: ItemColor;
  customColor?: string;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
}

export async function createTreeItem(input: CreateItemInput): Promise<TreeItem> {
  const redis = getRedisClient();
  let existing: TreeItem[] = [];

  if (redis) {
    await ensureRedisInitialized(redis);
    const hash = await redis.hgetall<Record<string, TreeItem>>(REDIS_KEYS.items);
    existing = hash ? Object.values(hash) : [];
  } else {
    const local = await readLocalStore();
    existing = Object.values(local.items);
  }

  if (existing.length >= MAX_ITEMS) {
    throw new Error("트리에 최대 300개까지 달 수 있어요");
  }

  const coords =
    typeof input.x === "number" && typeof input.y === "number"
      ? clampCoords(input.x, input.y)
      : pickOpenTreeSpot(existing);

  const maxZ = existing.reduce((max, item) => Math.max(max, item.zIndex || 0), 0);
  const id = `it_${crypto.randomBytes(6).toString("hex")}`;

  const item: TreeItem = {
    id,
    kind: input.kind,
    x: coords.x,
    y: coords.y,
    scale: input.scale ?? 1,
    rotation:
      input.rotation ??
      Math.round((Math.random() - 0.5) * (input.kind === "text" ? 8 : 10)),
    zIndex: maxZ + 1,
    color: input.color,
    ...(input.customColor ? { customColor: input.customColor } : {}),
    ...(input.kind === "object"
      ? { ornamentType: input.ornamentType ?? "bauble" }
      : input.kind === "text"
        ? {
            text: (input.text ?? "").trim().slice(0, 24),
            textStyle: input.textStyle ?? "paper",
            textFont: input.textFont ?? "batang",
          }
        : {
            imageUrl: input.imageUrl ?? "",
            imageFrame: input.imageFrame ?? "none",
          }),
    createdAt: new Date().toISOString(),
  };

  if (redis) {
    await redis.hset(REDIS_KEYS.items, { [id]: item });
  } else {
    const local = await readLocalStore();
    local.items[id] = item;
    await writeLocalStore(local);
  }

  return item;
}

export interface UpdateItemPatch {
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  zIndex?: number;
  bringToFront?: boolean;
  text?: string;
  textStyle?: TextTagStyle;
  textFont?: TextFontId;
  imageFrame?: ImageFrameStyle;
  color?: ItemColor;
  customColor?: string | null;
}

export async function updateTreeItem(
  id: string,
  patch: UpdateItemPatch
): Promise<TreeItem | null> {
  const redis = getRedisClient();
  let current: TreeItem | null = null;
  let all: TreeItem[] = [];

  if (redis) {
    await ensureRedisInitialized(redis);
    const hash = await redis.hgetall<Record<string, TreeItem>>(REDIS_KEYS.items);
    all = hash ? Object.values(hash) : [];
    current = hash?.[id] ?? null;
  } else {
    const local = await readLocalStore();
    all = Object.values(local.items);
    current = local.items[id] ?? null;
  }

  if (!current) return null;

  const coords =
    patch.x !== undefined || patch.y !== undefined
      ? clampCoords(patch.x ?? current.x, patch.y ?? current.y)
      : { x: current.x, y: current.y };

  const maxZ = all.reduce((m, it) => Math.max(m, it.zIndex || 0), 0);

  const next: TreeItem = {
    ...current,
    x: coords.x,
    y: coords.y,
    scale:
      patch.scale !== undefined
        ? Math.max(0.4, Math.min(2.6, Number(patch.scale.toFixed(2))))
        : current.scale,
    rotation:
      patch.rotation !== undefined
        ? Math.max(-180, Math.min(180, Math.round(patch.rotation)))
        : current.rotation,
    zIndex: patch.bringToFront
      ? maxZ + 1
      : patch.zIndex !== undefined
        ? patch.zIndex
        : current.zIndex,
    ...(current.kind === "text" && patch.text !== undefined
      ? { text: patch.text.trim().slice(0, 24) }
      : {}),
    ...(current.kind === "text" && patch.textStyle !== undefined
      ? { textStyle: patch.textStyle }
      : {}),
    ...(current.kind === "text" && patch.textFont !== undefined
      ? { textFont: patch.textFont }
      : {}),
    ...(current.kind === "image" && patch.imageFrame !== undefined
      ? { imageFrame: patch.imageFrame }
      : {}),
    ...(patch.color !== undefined ? { color: patch.color } : {}),
    ...(patch.customColor === null
      ? { customColor: undefined }
      : patch.customColor !== undefined
        ? { customColor: patch.customColor }
        : {}),
  };

  if (redis) {
    await redis.hset(REDIS_KEYS.items, { [id]: next });
  } else {
    const local = await readLocalStore();
    local.items[id] = next;
    await writeLocalStore(local);
  }

  return next;
}

export async function deleteTreeItem(id: string): Promise<boolean> {
  const redis = getRedisClient();
  let removedItem: TreeItem | null = null;
  let remaining: TreeItem[] = [];

  if (redis) {
    await ensureRedisInitialized(redis);
    const hash = await redis.hgetall<Record<string, TreeItem>>(REDIS_KEYS.items);
    if (!hash?.[id]) return false;
    removedItem = hash[id];
    const removed = await redis.hdel(REDIS_KEYS.items, id);
    if (removed <= 0) return false;
    remaining = Object.values(hash).filter((it) => it.id !== id);
  } else {
    const local = await readLocalStore();
    if (!local.items[id]) return false;
    removedItem = local.items[id];
    delete local.items[id];
    await writeLocalStore(local);
    remaining = Object.values(local.items);
  }

  // Clean up orphaned local upload file safely if no other item uses it
  const url = removedItem?.imageUrl;
  if (url && /^\/api\/uploads\/img_[a-f0-9]{16}\.(png|jpg|webp|gif)$/.test(url)) {
    const stillUsed = remaining.some((it) => it.imageUrl === url);
    if (!stillUsed) {
      const filename = url.split("/").pop()!;
      const filePath = path.join(process.cwd(), ".data", "uploads", filename);
      await fs.unlink(filePath).catch(() => {});
    }
  }
  return true;
}

export async function updateTreeSettings(patch: {
  title?: string;
  topper?: TreeTopper;
  scene?: SceneMode;
  ornamentStyle?: OrnamentStyleId;
}): Promise<TreeSettings> {
  const redis = getRedisClient();
  if (redis) {
    await ensureRedisInitialized(redis);
    const current =
      (await redis.get<TreeSettings>(REDIS_KEYS.settings)) ?? DEFAULT_SETTINGS;
    const next: TreeSettings = {
      ...DEFAULT_SETTINGS,
      ...current,
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.topper !== undefined ? { topper: patch.topper } : {}),
      ...(patch.scene !== undefined ? { scene: patch.scene } : {}),
      ...(patch.ornamentStyle !== undefined
        ? { ornamentStyle: patch.ornamentStyle }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    await redis.set(REDIS_KEYS.settings, next);
    return next;
  }

  const local = await readLocalStore();
  const next: TreeSettings = {
    ...DEFAULT_SETTINGS,
    ...local.settings,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.topper !== undefined ? { topper: patch.topper } : {}),
    ...(patch.scene !== undefined ? { scene: patch.scene } : {}),
    ...(patch.ornamentStyle !== undefined
      ? { ornamentStyle: patch.ornamentStyle }
      : {}),
    updatedAt: new Date().toISOString(),
  };
  local.settings = next;
  await writeLocalStore(local);
  return next;
}
