import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteTreeItem, updateTreeItem } from "@/lib/store";

const PatchItemSchema = z.object({
  x: z.number().finite().min(0).max(600).optional(),
  y: z.number().finite().min(0).max(780).optional(),
  scale: z.number().finite().min(0.4).max(2.6).optional(),
  rotation: z.number().finite().min(-180).max(180).optional(),
  zIndex: z.number().int().min(0).max(100000).optional(),
  bringToFront: z.boolean().optional(),
  text: z.string().trim().min(1).max(24).optional(),
  textStyle: z.enum(["paper", "ribbon", "wood", "plain"]).optional(),
  textFont: z.enum(["batang", "pen", "gaegu", "songmyung", "sans"]).optional(),
  imageFrame: z.enum(["none", "circle", "polaroid", "sticker"]).optional(),
  color: z
    .enum(["cranberry", "gold", "ivory", "pine", "sky", "cinnamon"])
    .optional(),
  customColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = PatchItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "수정 값을 확인해 주세요" },
        { status: 400 }
      );
    }

    const item = await updateTreeItem(id, parsed.data);
    if (!item) {
      return NextResponse.json(
        { error: "장식을 찾지 못했습니다" },
        { status: 404 }
      );
    }
    return NextResponse.json({ item });
  } catch (error) {
    console.error("Failed to patch item", error);
    return NextResponse.json(
      { error: "장식을 수정하지 못했습니다" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ok = await deleteTreeItem(id);
    if (!ok) {
      return NextResponse.json(
        { error: "장식을 찾지 못했습니다" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete item", error);
    return NextResponse.json(
      { error: "장식을 삭제하지 못했습니다" },
      { status: 500 }
    );
  }
}
