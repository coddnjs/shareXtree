import { NextResponse } from "next/server";
import { z } from "zod";
import { updateTreeSettings } from "@/lib/store";

const SettingsSchema = z.object({
  title: z.string().trim().min(1).max(28).optional(),
  topper: z.enum(["none", "star", "ribbon", "snowflake"]).optional(),
  scene: z.enum(["snow", "fireplace"]).optional(),
  ornamentStyle: z
    .enum([
      "flat-matte",
      "soft-pastel",
      "vintage-sepia",
      "frost-winter",
      "muted-film",
      "paper-cutout",
      "ink-charcoal",
      "warm-candle",
      "deep-forest",
      "original",
    ])
    .optional(),
});

export async function PATCH(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = SettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "설정 값을 확인해 주세요" },
        { status: 400 }
      );
    }

    const settings = await updateTreeSettings(parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Failed to update settings", error);
    return NextResponse.json(
      { error: "설정을 저장하지 못했습니다" },
      { status: 500 }
    );
  }
}
