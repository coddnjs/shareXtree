import { NextResponse } from "next/server";
import { z } from "zod";
import { createTreeItem } from "@/lib/store";

const CreateItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("object"),
    scene: z.enum(["snow", "fireplace"]).optional(),
    ornamentType: z.enum([
      "velvet-bow",
      "bauble",
      "striped-bauble",
      "star-charm",
      "bear",
      "candle",
      "bell",
      "stocking",
      "candy-cane",
      "gift",
      "house",
      "nutcracker",
      "wreath",
      "gingerbread",
      "cocoa",
      "reindeer",
      "snowflake",
      "pinecone",
    ]),
    color: z.enum(["cranberry", "gold", "ivory", "pine", "sky", "cinnamon"]),
    customColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    x: z.number().finite().min(0).max(600).optional(),
    y: z.number().finite().min(0).max(780).optional(),
    scale: z.number().finite().min(0.6).max(2.2).optional(),
    rotation: z.number().finite().min(-45).max(45).optional(),
  }),
  z.object({
    kind: z.literal("text"),
    scene: z.enum(["snow", "fireplace"]).optional(),
    text: z.string().trim().min(1, "텍스트를 입력해 주세요").max(24),
    textStyle: z.enum(["paper", "ribbon", "wood", "plain"]).default("paper"),
    textFont: z
      .enum(["batang", "pen", "gaegu", "songmyung", "sans"])
      .default("batang"),
    color: z.enum(["cranberry", "gold", "ivory", "pine", "sky", "cinnamon"]),
    customColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    x: z.number().finite().min(0).max(600).optional(),
    y: z.number().finite().min(0).max(780).optional(),
    scale: z.number().finite().min(0.4).max(2.6).optional(),
    rotation: z.number().finite().min(-180).max(180).optional(),
  }),
  z.object({
    kind: z.literal("image"),
    scene: z.enum(["snow", "fireplace"]).optional(),
    imageUrl: z
      .string()
      .regex(
        /^\/api\/uploads\/img_[a-f0-9]{16}\.(png|jpg|webp|gif)$/,
        "올바른 이미지 주소가 아닙니다"
      ),
    imageFrame: z
      .enum(["none", "circle", "polaroid", "sticker"])
      .default("none"),
    color: z
      .enum(["cranberry", "gold", "ivory", "pine", "sky", "cinnamon"])
      .default("ivory"),
    x: z.number().finite().min(0).max(600).optional(),
    y: z.number().finite().min(0).max(780).optional(),
    scale: z.number().finite().min(0.4).max(2.6).optional(),
    rotation: z.number().finite().min(-180).max(180).optional(),
  }),
]);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = CreateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "입력값을 확인해 주세요" },
        { status: 400 }
      );
    }

    const item = await createTreeItem(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Failed to create item", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "장식을 추가하지 못했습니다",
      },
      { status: 500 }
    );
  }
}
